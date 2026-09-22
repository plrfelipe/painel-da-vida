import io,json,unittest
from unittest.mock import patch
import app

A='11111111-1111-4111-8111-111111111111'
B='22222222-2222-4222-8222-222222222222'
class AppTests(unittest.TestCase):
 def test_public_version_matches_html_and_is_not_cached(self):
  for path in ('/api/version','/','/static/panel-updates.js'):
   responses=[]
   env={'PATH_INFO':path,'REQUEST_METHOD':'GET','CONTENT_LENGTH':'0','wsgi.input':io.BytesIO()}
   body=b''.join(app.application(env,lambda s,h:responses.append((s,dict(h)))))
   self.assertTrue(responses[0][0].startswith('200'))
   self.assertEqual(responses[0][1]['Cache-Control'],'no-store')
   if path=='/api/version':self.assertEqual(json.loads(body),{'version':app.BUILD_VERSION})
   if path=='/':self.assertIn(f'<meta name="pv-build" content="{app.BUILD_VERSION}">'.encode(),body)
   if path.endswith('.js'):self.assertIn(b'window.PanelUpdates',body)
 def test_theme_favicons_are_public(self):
  for path,color in (('/favicon-light.svg',b'#0d0d0d'),('/favicon-dark.svg',b'#ffffff')):
   responses=[]
   env={'PATH_INFO':path,'REQUEST_METHOD':'GET','CONTENT_LENGTH':'0','wsgi.input':io.BytesIO()}
   body=b''.join(app.application(env,lambda s,h:responses.append((s,dict(h)))))
   self.assertTrue(responses[0][0].startswith('200'))
   self.assertEqual(responses[0][1]['Content-Type'],'image/svg+xml; charset=utf-8')
   self.assertIn(color,body)
 def test_dashboard_styles_are_public_and_use_neutral_chrome(self):
  responses=[]
  env={'PATH_INFO':'/static/dashboard.css','REQUEST_METHOD':'GET','CONTENT_LENGTH':'0','wsgi.input':io.BytesIO()}
  body=b''.join(app.application(env,lambda s,h:responses.append((s,dict(h)))))
  self.assertTrue(responses[0][0].startswith('200'))
  self.assertEqual(responses[0][1]['Content-Type'],'text/css; charset=utf-8')
  self.assertIn(b'[data-view="dash"]',body)
  self.assertNotIn(b'var(--ok)',body)
  self.assertIn(b'calc(var(--fs-hero) * 1.15)',body)
  self.assertNotIn(b'.heroConstel',body)
 def call(self,path,method='GET',body=None,token=None):
  raw=json.dumps(body).encode() if body is not None else b''
  env={'PATH_INFO':path,'REQUEST_METHOD':method,'CONTENT_LENGTH':str(len(raw)),'wsgi.input':io.BytesIO(raw)}
  if token:env['HTTP_AUTHORIZATION']='Bearer '+token
  status=[]
  result=b''.join(app.application(env,lambda s,h:status.append(int(s.split()[0]))))
  return status[0],json.loads(result)
 def test_no_anonymous_personal_endpoints(self):
  for path in ('/api/estado','/api/falar','/abrir','/api/biblia','/api/livros/essenc.pdf'):
   self.assertEqual(self.call(path)[0],401)
 def test_default_book_requires_verified_identity(self):
  with patch('app.supa',return_value={'id':A}):
   status=[]
   env={'PATH_INFO':'/api/livros/essenc.pdf','REQUEST_METHOD':'GET','CONTENT_LENGTH':'0','wsgi.input':io.BytesIO(),
        'HTTP_AUTHORIZATION':'Bearer a'}
   body=b''.join(app.application(env,lambda s,h:status.append((int(s.split()[0]),dict(h)))))
   self.assertEqual(status[0][0],200);self.assertEqual(status[0][1]['Content-Type'],'application/pdf')
   self.assertTrue(body.startswith(b'%PDF-'))
 def test_private_files_not_served(self):
  for path in ('/dados.json','/schema.sql','/.env','/server.py','/../app.py'):
   self.assertEqual(self.call(path)[0],404)
 def test_unconfigured_fails_closed(self):
  with patch.dict('os.environ',{},clear=True):self.assertEqual(self.call('/api/config')[0],503)
 def test_read_filters_verified_identity(self):
  def provider(path,token,*args):
   if path=='/auth/v1/user':return {'id':A,'created_at':'2026-09-04'}
   self.assertIn('user_id=eq.'+A,path);self.assertNotIn(B,path);return []
  with patch('app.supa',side_effect=provider):
   status,result=self.call('/api/estado',token='a')
   self.assertEqual(status,200);self.assertEqual(result['state']['financas']['contas'],[])
 def test_write_uses_caller_token_not_body_owner(self):
  def provider(path,token,method='GET',body=None):
   self.assertEqual(token,'a')
   if path=='/auth/v1/user':return {'id':A}
   self.assertEqual(path,'/rest/v1/rpc/save_panel_state')
   self.assertNotIn('user_id',body)
   return {'revision':1}
  with patch('app.supa',side_effect=provider):
   self.assertEqual(self.call('/api/estado','POST',{'user_id':B,'state':{},'revision':0},'a')[0],200)
 def test_stale_save_is_reported(self):
  def provider(path,*args):
   if path=='/auth/v1/user':return {'id':A}
   raise app.APIError(409,'Conflict')
  with patch('app.supa',side_effect=provider):
   self.assertEqual(self.call('/api/estado','POST',{'state':{},'revision':1},'a')[0],409)
 def test_invalid_revision(self):
  with patch('app.supa',return_value={'id':A}):
   for rev in (None,-1,True,'1'):
    self.assertEqual(self.call('/api/estado','POST',{'state':{},'revision':rev},'a')[0],400)
 def test_voice_uses_request_date_and_scoped_state(self):
  state={'dias':{},'habitos':[{'id':'treino','n':'Treino'}]}
  def provider(path,token,method='GET',body=None):
   if path=='/auth/v1/user':return {'id':A}
   if path.startswith('/rest/v1/panel_states'):return [{'state':state,'revision':2}]
   self.assertTrue(body['p_state']['dias']['2026-09-03']['habitos']['treino'])
   self.assertEqual(body['p_revision'],2);return {'revision':3}
  with patch('app.supa',side_effect=provider):
   status,j=self.call('/api/falar','POST',{'frase':'marque treino ontem','date':'2026-09-04','revision':2},'a')
   self.assertEqual(status,200);self.assertEqual(j['revision'],3)
 def test_welcome_requires_identity(self):
  self.assertEqual(self.call('/api/boas-vindas','POST')[0],401)
 def test_welcome_goes_once_to_own_email_right_after_confirmation(self):
  import datetime,os
  app._boas_vindas_enviadas.clear()
  agora=datetime.datetime.now(datetime.timezone.utc)
  user={'id':A,'email':'eu@exemplo.com','email_confirmed_at':(agora-datetime.timedelta(minutes=2)).isoformat(),
        'user_metadata':{'name':'Ana <b>'}}
  enviados=[]
  class Resp:
   def __enter__(s):return s
   def __exit__(s,*a):return False
  def fake_urlopen(req,timeout=0):
   enviados.append(json.loads(req.data));return Resp()
  with patch.dict(os.environ,{'RESEND_API_KEY':'re_teste'}),patch('app.supa',return_value=user),patch('app.request.urlopen',side_effect=fake_urlopen):
   self.assertEqual(self.call('/api/boas-vindas','POST',token='a'),(200,{'enviado':True}))
   self.assertEqual(self.call('/api/boas-vindas','POST',token='a'),(200,{'enviado':False}))   # nunca repete
  self.assertEqual(len(enviados),1)
  self.assertEqual(enviados[0]['to'],['eu@exemplo.com'])
  self.assertIn('Boas-vindas, Ana &lt;b&gt;',enviados[0]['html'])                           # nome escapado
  self.assertNotIn('{{SAUDACAO}}',enviados[0]['html'])
 def test_welcome_not_sent_for_old_accounts_or_without_key(self):
  import datetime,os
  app._boas_vindas_enviadas.clear()
  antigo={'id':B,'email':'x@exemplo.com','email_confirmed_at':'2026-01-01T00:00:00+00:00'}
  with patch.dict(os.environ,{'RESEND_API_KEY':'re_teste'}),patch('app.request.urlopen') as envio:
   self.assertFalse(app.enviar_boas_vindas(antigo))
   envio.assert_not_called()
  recente=dict(antigo,email_confirmed_at=datetime.datetime.now(datetime.timezone.utc).isoformat())
  with patch.dict(os.environ,{'RESEND_API_KEY':''}),patch('app.request.urlopen') as envio:
   self.assertFalse(app.enviar_boas_vindas(recente))
   envio.assert_not_called()

if __name__=='__main__':unittest.main()
