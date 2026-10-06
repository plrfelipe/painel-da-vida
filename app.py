"""Painel web: bearer authentication, owner-only database access, no local user files."""
import datetime
import hashlib
import json
import mimetypes
import os
from pathlib import Path
import re
from urllib import request, error, parse
from wsgiref.simple_server import make_server
from voice import interpretar

ROOT = Path(__file__).resolve().parent
def build_version():
    digest = hashlib.sha256()
    for file in sorted(ROOT.iterdir()):
        if file.is_file() and file.suffix in ('.html', '.css', '.js', '.py') and not file.name.startswith('test_'):
            digest.update(file.name.encode())
            digest.update(file.read_bytes())
    return digest.hexdigest()[:24]

BUILD_VERSION = build_version()
MAX_BODY = 1_000_000
LIVROS_PADRAO={'essenc','rapido','quebrando','vontade','humor','transurfing','reprogramar-mente','praticas-ocultas'}

class APIError(Exception):
    def __init__(self, status, message):
        self.status, self.message = status, message

def config():
    url = os.environ.get('SUPABASE_URL', '').rstrip('/')
    key = os.environ.get('SUPABASE_PUBLISHABLE_KEY', '')
    # Only use a public key. Never expose or use a service-role key for user access.
    if not url.startswith('https://') or not key:
        raise APIError(503, 'A publicação ainda está sendo configurada.')
    if key.startswith('sb_secret_'):
        raise APIError(503, 'Use a chave publicável do projeto.')
    if key.startswith('eyJ'):
        import base64
        try:
            payload=json.loads(base64.urlsafe_b64decode(key.split('.')[1]+'==='))
            if payload.get('role') != 'anon': raise ValueError()
        except Exception:
            raise APIError(503, 'Use a chave pública anon ou publishable.')
    return url, key

def supa(path, token, method='GET', body=None):
    url,key=config()
    headers={'apikey':key, 'Authorization':'Bearer '+token, 'Content-Type':'application/json'}
    req=request.Request(url+path, headers=headers, method=method,
                        data=None if body is None else json.dumps(body,allow_nan=False).encode())
    try:
        with request.urlopen(req, timeout=15) as response:
            data=response.read()
            return json.loads(data) if data else None
    except error.HTTPError as exc:
        if exc.code in (401,403): raise APIError(401, 'Entre novamente para continuar.')
        if exc.code == 409: raise APIError(409, 'Alteração simultânea: recarregue antes de continuar.')
        raise APIError(502, 'Não foi possível acessar seus dados. Tente novamente.')
    except (error.URLError, TimeoutError):
        raise APIError(503, 'Serviço temporariamente indisponível. Tente novamente.')

def identity(env):
    auth=env.get('HTTP_AUTHORIZATION','')
    if not auth.startswith('Bearer ') or len(auth)>16000:
        raise APIError(401,'Entre na sua conta para continuar.')
    token=auth[7:]
    user=supa('/auth/v1/user',token)
    uid=user.get('id','')
    if not re.fullmatch(r'[0-9a-fA-F-]{36}',uid): raise APIError(401,'Sessão inválida.')
    return token,user

def initial_state(user):
    return {'perfil':{'inicio':user.get('created_at',datetime.date.today().isoformat())[:10]},
            'financas':{'contas':[],'transacoes':[],'fixos':[]},'metas':[],
            'corpo':{'peso':0,'pesagens':[]}}

def read_state(token,user):
    rows=supa('/rest/v1/panel_states?select=state,revision&user_id=eq.'+user['id'],token)
    return rows[0] if rows else {'state':initial_state(user),'revision':0}

def body_json(env):
    try: size=int(env.get('CONTENT_LENGTH') or 0)
    except ValueError: raise APIError(400,'Pedido inválido.')
    if size<1 or size>MAX_BODY: raise APIError(413,'O registro excede o limite de tamanho.')
    try:
        value=json.loads(env['wsgi.input'].read(size),parse_constant=lambda _: (_ for _ in ()).throw(ValueError()))
    except (ValueError,UnicodeDecodeError): raise APIError(400,'Dados inválidos.')
    if not isinstance(value,dict): raise APIError(400,'Dados inválidos.')
    return value

def validate_revision(value):
    if type(value) is not int or value<0: raise APIError(400,'Versão do registro inválida.')

def save_state(token,state,revision):
    validate_revision(revision)
    if not isinstance(state,dict): raise APIError(400,'Estado inválido.')
    return supa('/rest/v1/rpc/save_panel_state',token,'POST',{'p_state':state,'p_revision':revision})

RESEND_URL='https://api.resend.com/emails'
REMETENTE='Painel da Vida <painel@contas.odarkflow.online>'
JANELA_BOAS_VINDAS=15*60   # só conta confirmada há poucos minutos recebe: o endpoint não vira disparador de e-mail
_boas_vindas_enviadas=set()

def boas_vindas_html(nome):
    import html as _html
    saudacao=f'Boas-vindas, {_html.escape(nome)}' if nome else 'Boas-vindas ao Painel da Vida'
    modelo=(ROOT/'email-boas-vindas.html').read_text(encoding='utf-8')
    return modelo.replace('{{SAUDACAO}}',saudacao)

def enviar_boas_vindas(user,agora=None):
    """Manda uma vez, para o próprio e-mail da conta, logo após a confirmação."""
    chave=os.environ.get('RESEND_API_KEY','')
    if not chave: return False
    uid=user.get('id');email=user.get('email') or ''
    confirmado=user.get('email_confirmed_at') or ''
    if not email or not confirmado or uid in _boas_vindas_enviadas: return False
    try: quando=datetime.datetime.fromisoformat(confirmado.replace('Z','+00:00'))
    except ValueError: return False
    agora=agora or datetime.datetime.now(datetime.timezone.utc)
    if not 0<=(agora-quando).total_seconds()<=JANELA_BOAS_VINDAS: return False
    nome=str((user.get('user_metadata') or {}).get('name') or '').strip()[:60]
    corpo={'from':REMETENTE,'to':[email],'subject':'Seu painel está pronto','html':boas_vindas_html(nome)}
    req=request.Request(RESEND_URL,method='POST',data=json.dumps(corpo).encode(),
                        headers={'Authorization':'Bearer '+chave,'Content-Type':'application/json'})
    try:
        with request.urlopen(req,timeout=15): pass
    except (error.HTTPError,error.URLError,TimeoutError):
        return False
    _boas_vindas_enviadas.add(uid)
    return True

def route(env):
    path=env.get('PATH_INFO','/');method=env.get('REQUEST_METHOD','GET')
    if method=='GET' and path=='/healthz': return 200,{'ok':True}
    if method=='GET' and path=='/api/version': return 200,{'version':BUILD_VERSION}
    if method=='GET' and path=='/api/config':
        url,key=config();return 200,{'url':url,'key':key}
    if method=='GET' and path in ('/','/account/update-password'):
        html=(ROOT/'index.html').read_bytes().replace(b'</head>',f'<meta name="pv-build" content="{BUILD_VERSION}"></head>'.encode(),1)
        return 200,html,'text/html; charset=utf-8'
    if method=='GET' and path in ('/favicon-light.svg','/favicon-dark.svg'):
        file=ROOT/Path(path).name
        return 200,file.read_bytes(),'image/svg+xml; charset=utf-8'
    if method=='GET' and path in ('/static/account.js','/static/account.css','/static/onboarding.js','/static/onboarding.css','/static/editar.js','/static/editar.css','/static/dashboard.css','/static/panel-core.js','/static/panel-features.js','/static/panel-features.css','/static/panel-updates.js'):
        file=ROOT/Path(path).name
        return 200,file.read_bytes(),mimetypes.guess_type(str(file))[0]+'; charset=utf-8'
    if method=='GET' and path=='/static/intro-mobile.webm':
        return 200,(ROOT/'intro-mobile.webm').read_bytes(),'video/webm'
    if method=='GET' and path=='/static/intro.webm':
        # vinheta de abertura: binario, sem charset
        return 200,(ROOT/'intro.webm').read_bytes(),'video/webm'
    if method=='GET' and path=='/static/confetti.json':
        return 200,(ROOT/'confetti.json').read_bytes(),'application/json; charset=utf-8'
    if method=='GET' and path=='/static/transurfing.json':
        # licoes diarias do curso Transurfing (aba Direcao)
        return 200,(ROOT/'transurfing.json').read_bytes(),'application/json; charset=utf-8'
    if method=='GET' and path in ('/static/mantra.mp3','/static/mantra-grana.mp3','/static/click.mp3'):
        # audio binario: sem charset
        return 200,(ROOT/Path(path).name).read_bytes(),'audio/mpeg'
    if method=='GET' and path.startswith('/static/capas/'):
        # capas dos livros iniciais: so nomes simples dentro de capas/, nada de subir diretorio
        nome=path[len('/static/capas/'):]
        if not re.fullmatch(r'[a-z0-9-]{1,40}\.(?:svg|jpe?g|png|webp)',nome): raise APIError(404,'Nao encontrado.')
        arquivo=ROOT/'capas'/nome
        if not arquivo.is_file(): raise APIError(404,'Nao encontrado.')
        return 200,arquivo.read_bytes(),mimetypes.guess_type(str(arquivo))[0] or 'application/octet-stream'
    livro=re.fullmatch(r'/api/livros/([a-z0-9-]{1,40})\.pdf',path)
    if path not in ('/api/estado','/api/falar','/api/biblia','/abrir','/api/boas-vindas') and not livro:
        raise APIError(404,'Não encontrado.')
    token,user=identity(env)
    if path=='/api/boas-vindas':
        if method!='POST': raise APIError(405,'Método não permitido.')
        return 200,{'enviado':enviar_boas_vindas(user)}
    if livro:
        if method!='GET': raise APIError(405,'Método não permitido.')
        livro_id=livro.group(1)
        if livro_id not in LIVROS_PADRAO: raise APIError(404,'Livro não encontrado.')
        arquivo=ROOT/'livros'/f'{livro_id}.pdf'
        if not arquivo.is_file(): raise APIError(404,'Livro não encontrado.')
        return 200,arquivo.read_bytes(),'application/pdf'
    if path=='/api/estado':
        if method=='GET': return 200,read_state(token,user)
        if method=='POST':
            b=body_json(env);return 200,save_state(token,b.get('state'),b.get('revision'))
    if path=='/api/falar' and method=='POST':
        b=body_json(env);phrase=b.get('frase')
        if not isinstance(phrase,str) or not phrase.strip() or len(phrase)>1500:
            raise APIError(400,'Diga uma frase de até 1500 caracteres.')
        validate_revision(b.get('revision'))
        try: day=datetime.date.fromisoformat(b.get('date',''))
        except (ValueError,TypeError): raise APIError(400,'Data inválida.')
        current=read_state(token,user)
        if current['revision']!=b['revision']: raise APIError(409,'O painel mudou em outro aparelho.')
        e=current['state']
        for k in ('dias','tarefas','marcos','revisoes','desafios','mercado'):e.setdefault(k,{})
        for k in ('habitos','metas','promessas','pendentes','biblioteca','semana1'):e.setdefault(k,[])
        e.setdefault('estudo',{}).setdefault('pg',{})
        e.setdefault('nofap',{})
        for k,v in {'inicio':day.isoformat(),'recaidas':[],'recorde':0,'transmutacao':{}}.items():e['nofap'].setdefault(k,v)
        e.setdefault('devocional',{})
        for k,v in {'historico':{},'plano':{'dia':0,'feitos':[]},'favoritos':[],'oracoes':{},'grifos':{},'trilhasTema':{}}.items():e['devocional'].setdefault(k,v)
        e.setdefault('corpo',{})
        for k,v in {'peso':0,'pesagens':[],'registros':{},'esteira':{}}.items():e['corpo'].setdefault(k,v)
        e['mercado'].setdefault('itens',[])
        try: actions,date,ok=interpretar(phrase.strip(),e,day)
        except (TypeError,ValueError,KeyError,IndexError):raise APIError(400,'Não foi possível aplicar esse comando.')
        saved=save_state(token,e,current['revision'])
        return 200,{'ok':ok,'acoes':[{'t':t,'n':n} for t,n in actions],'dia':date,'revision':saved['revision']}
    if path=='/api/biblia':
        # The existing frontend falls back to the public Almeida endpoint.
        raise APIError(503,'Tradução NVI não configurada. Use Almeida.')
    if path=='/abrir':raise APIError(404,'Este livro local não está disponível na versão web.')
    raise APIError(405,'Método não permitido.')

def application(env,start_response):
    # Monitores de uptime e previas de link usam HEAD; responde como GET, sem corpo.
    head=env.get('REQUEST_METHOD')=='HEAD'
    if head: env=dict(env,REQUEST_METHOD='GET')
    try:
        result=route(env);status,payload=result[:2]
        kind=result[2] if len(result)>2 else 'application/json; charset=utf-8'
        data=payload if isinstance(payload,bytes) else json.dumps(payload,ensure_ascii=False,allow_nan=False).encode()
    except APIError as exc:
        status=exc.status;kind='application/json; charset=utf-8';data=json.dumps({'erro':exc.message}).encode()
    except Exception:
        status=500;kind='application/json; charset=utf-8';data=b'{"erro":"Falha interna. Tente novamente."}'
    if head: data=b''
    from http import HTTPStatus
    start_response(f'{status} {HTTPStatus(status).phrase}',[
        ('Content-Type',kind),('Content-Length',str(len(data))),('Cache-Control','no-store'),
        ('X-Content-Type-Options','nosniff'),('X-Frame-Options','DENY'),
        ('Referrer-Policy','no-referrer'),('Permissions-Policy','camera=(), geolocation=()')])
    return [data]

if __name__=='__main__':
    with make_server('127.0.0.1',int(os.environ.get('PORT','8091')),application) as server:
        print(f'Painel de teste: http://127.0.0.1:{server.server_port}',flush=True)
        server.serve_forever()
