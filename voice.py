import re, unicodedata, datetime, difflib
CAIXAS = ['Dormiu às 23h', 'Acordou às 7h', 'Treinou', 'Bloco 9–12 protegido', 'Entrega publicada']
LIVROS = {'guerra': ('A Guerra da Arte', 168), 'essenc': ('Essencialismo', 272), 'habitos': ('Hábitos Atômicos', 320), 'dormimos': ('Por Que Nós Dormimos', 432), 'ofertas': ('Ofertas Milionárias', 224), 'naval': ('O Almanaque de Naval Ravikant', 240)}
HAB_KW = {'acordar': 'acord\\w*\\s+(?:cedo|no horario|as \\d)|acordei', 'devocional': 'devocional|devoc\\w*|gratid\\w*', 'sol': 'tom\\w*\\s*sol|peguei sol|\\bsol\\b|thoma\\w+|tomass\\w*|tomas\\b', 'treino': 'trein\\w*|musculacao|academia|malhei|malhar', 'trabalho': 'trabalh\\w*', 'nofap': 'no\\s*f[ae]p\\w*|nof[ae]p\\w*|no\\s*feb\\w*|nofeb\\w*', 'leitura': '\\bleitura\\b|\\bli\\b|\\blendo\\b|\\bler\\b|\\bleia\\b|\\blei\\b'}
PLANO_LIVROS = [('1 joão', 5), ('provérbios', 31), ('filipenses', 4), ('joão', 21), ('mateus', 28), ('marcos', 16), ('lucas', 24), ('gênesis', 50), ('apocalipse', 22)]
PLANO_LEITURA = [f'{l} {i + 1}' for l, n in PLANO_LIVROS for i in range(n)]
ESTAGIOS_DEVO = ['musica', 'ler', 'meditar', 'orar', 'registrar']
ESTAGIO_KW = {0: 'musica|ambiente', 1: '\\bler\\b|leitura', 2: 'medita', 3: '\\borar\\b|orei|oracao', 4: 'registr|diario'}
CAT_ORACAO_KW = {'Gratidão': 'gratid', 'Confissão': 'confiss', 'Pedidos': 'pedido', 'Família': 'famili', 'Trabalho': 'trabalh', 'Direção': 'direcao', 'Proteção': 'protecao', 'Pessoas específicas': 'pessoa'}
LIVRO_KW = {'guerra': 'guerra da arte|pressfield', 'essenc': 'essencialismo|mckeown', 'habitos': 'habitos atomicos|james clear', 'dormimos': 'por que (nos )?dormimos|walker', 'ofertas': 'ofertas milionarias|hormozi', 'naval': 'naval|almanaque'}

def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    return ''.join((c for c in s if unicodedata.category(c) != 'Mn'))
NUM_UNI = {'zero': 0, 'um': 1, 'uma': 1, 'dois': 2, 'duas': 2, 'tres': 3, 'quatro': 4, 'cinco': 5, 'seis': 6, 'sete': 7, 'oito': 8, 'nove': 9, 'dez': 10, 'onze': 11, 'doze': 12, 'treze': 13, 'catorze': 14, 'quatorze': 14, 'quinze': 15, 'dezesseis': 16, 'dezessete': 17, 'dezoito': 18, 'dezenove': 19}
NUM_DEZ = {'vinte': 20, 'trinta': 30, 'quarenta': 40, 'cinquenta': 50, 'sessenta': 60, 'setenta': 70, 'oitenta': 80, 'noventa': 90}

def extrai_numero(txt):
    """Primeiro número no texto — em dígitos ou por extenso (até noventa e nove)."""
    m = re.search('\\d+', txt)
    if m:
        return int(m.group())
    m = re.search('\\b(' + '|'.join(NUM_DEZ) + ')(?:\\s+e\\s+(' + '|'.join(NUM_UNI) + '))?\\b', txt)
    if m:
        return NUM_DEZ[m.group(1)] + (NUM_UNI[m.group(2)] if m.group(2) else 0)
    m = re.search('\\b(' + '|'.join(NUM_UNI) + ')\\b', txt)
    return NUM_UNI[m.group(1)] if m else None

def interpretar(frase, e, hoje):
    """Aplica uma frase falada no estado. Devolve (acoes, dia_iso)."""
    f = norm(frase)
    acoes = []
    dia = hoje
    if re.search('\\banteontem\\b', f):
        dia = hoje - datetime.timedelta(days=2)
    elif re.search('\\bontem\\b', f):
        dia = hoje - datetime.timedelta(days=1)
    s = dia.isoformat()
    reg = e['dias'].setdefault(s, {})
    nome_hab = {h['id']: h['n'] for h in e['habitos']}
    nome_prom = {p['id']: p['n'] for p in e.get('promessas', [])}
    reconhecido = [0]

    def set_hab(hid, v):
        reconhecido[0] += 1
        h = reg.setdefault('habitos', {})
        if h.get(hid) == v:
            return
        h[hid] = v
        acoes.append(('ok' if v else 'no', nome_hab.get(hid, hid)))

    def set_prom(pid, v, sempre=False):
        reconhecido[0] += 1
        pr = reg.setdefault('promessas', {})
        nome = nome_prom.get(pid, pid)
        se_mudou = pr.get(pid) if v else pr.pop(pid, False)
        if v:
            pr[pid] = True
        if se_mudou == v and (not sempre):
            return
        acoes.append(('ok' if v else 'no', nome))

    def set_cx(i, v):
        reconhecido[0] += 1
        cx = reg.get('caixas')
        if not isinstance(cx, list) or len(cx) != 5:
            cx = [False] * 5
            reg['caixas'] = cx
        if cx[i] == v:
            return
        cx[i] = v
        acoes.append(('ok' if v else 'no', CAIXAS[i]))
    if re.search('fiz tudo|tudo feito|marca tudo|completei tudo|so nao fiz|so nao teve', f):
        for h in e['habitos']:
            set_hab(h['id'], True)
    if re.search('\\breca[ií]\\b|recaida|zerei|zerou o contador|voltei a zero|perdi a sequencia', f):
        nf = e['nofap']
        antes = (dia - datetime.date.fromisoformat(nf['inicio'])).days + 1
        nf['recorde'] = max(nf.get('recorde', 0), antes)
        if s not in nf['recaidas']:
            nf['recaidas'].append(s)
            nf['recaidas'].sort()
        nf['inicio'] = s
        acoes.append(('no', f"Contador zerado — recorde segue em {nf['recorde']} dias"))
        return (acoes, s, True)
    m = re.search('(?:transmutei|transmutacao|criei|energia virou)[:,]?\\s+(.+)', f)
    if m:
        txt = frase[m.start(1):].strip().rstrip('.')
        e['nofap']['transmutacao'][s] = txt[:1].upper() + txt[1:]
        acoes.append(('ok', f"Transmutação: {e['nofap']['transmutacao'][s]}"))
        return (acoes, s, True)
    m = re.search('\\b(acordei|(?:tomei|bebi)\\s+cafe|(?:tomei|peguei)\\s+sol)\\b\\s*(?:as|às)?\\s*(?:(meio[- ]?dia)|(\\d{1,2})(?:[:h.](\\d{1,2}))?)\\s*(?:horas?\\b|h\\b)?\\s*(e\\s+meia)?\\s*(da\\s+tarde|da\\s+noite)?', f)
    if m:
        if m.group(2):
            hh, mm = (12, 0)
        else:
            hh, mm = (int(m.group(3)), int(m.group(4) or 0))
        if m.group(5):
            mm = 30
        if m.group(6) and hh < 12:
            hh += 12
        if hh <= 23 and mm <= 59:
            reconhecido[0] += 1
            campo = 'acordei' if 'acordei' in m.group(1) else 'cafe' if 'cafe' in m.group(1) else 'sol'
            t = f'{hh:02d}:{mm:02d}'
            reg.setdefault('horarios', {})[campo] = t
            nome = {'acordei': 'Acordei', 'cafe': 'Café', 'sol': 'Sol'}[campo]
            if campo == 'sol':
                reg.setdefault('habitos', {})['sol'] = True
            if campo == 'acordei' and t <= '08:30':
                reg.setdefault('habitos', {})['acordar'] = True
            if campo == 'cafe' and t > '16:00':
                reg.setdefault('promessas', {}).pop('cafeina', None)
                acoes.append(('no', 'Sem cafeína 16h — quebrada'))
            acoes.append(('ok', f'{nome} às {t}'))
            return (acoes, s, True)
    if not re.search('\\bnao\\s+comi\\b', f):
        m = re.search('\\b(?:comi|fechei a janela)\\b(?:\\s+as?)?\\s*(?:(agora)|(meio[- ]?dia)|(\\d{1,2})(?:[:h.](\\d{1,2}))?)\\s*(?:horas?\\b|h\\b)?\\s*(e\\s+meia)?', f)
        so_comi = re.search('\\bcomi\\s*$', f)
        if m or so_comi:
            if m and m.group(3) is not None:
                hh, mm = (int(m.group(3)), int(m.group(4) or 0))
                if m.group(5):
                    mm = 30
            elif m and m.group(2):
                hh, mm = (12, 0)
            else:
                ag = datetime.datetime.now()
                hh, mm = (ag.hour, ag.minute)
            if hh <= 23 and mm <= 59:
                reconhecido[0] += 1
                t = f'{hh:02d}:{mm:02d}'
                ag = datetime.datetime.now()
                dia_ref = s
                if dia == hoje and hh * 60 + mm > ag.hour * 60 + ag.minute + 5:
                    dia_ref = (dia - datetime.timedelta(days=1)).isoformat()
                lst = e.setdefault('saude', {}).setdefault('refeicoes', {}).setdefault(dia_ref, [])
                if t not in lst:
                    lst.append(t)
                    lst.sort()
                acoes.append(('ok', f'Refeição às {t}'))
                return (acoes, s, True)
    m = re.search('pesei\\s+(\\d{2,3})(?:[.,](\\d))?(\\s+e meio)?', f)
    if m:
        kg = float(m.group(1)) + (float(m.group(2)) / 10 if m.group(2) else 0) + (0.5 if m.group(3) else 0)
        c = e['corpo']
        c['peso'] = kg
        c['pesagens'] = [p for p in c['pesagens'] if p['d'] != s] + [{'d': s, 'kg': kg}]
        c['pesagens'].sort(key=lambda p: p['d'])
        acoes.append(('ok', f"Pesagem — {str(kg).replace('.', ',')} kg"))
        return (acoes, s, True)
    m = re.search('esteira', f)
    if m:
        janela = f[max(0, m.start() - 30):m.end() + 30]
        mins = extrai_numero(janela) or 20
        e['corpo']['esteira'][s] = mins
        acoes.append(('ok', f'Esteira — {mins} min'))
        return (acoes, s, True)
    m = re.search('registro do treino[:,]?\\s+(.+)', f)
    if m:
        txt = frase[m.start(1):].strip().rstrip('.')
        e['corpo']['registros'][s] = txt[:1].upper() + txt[1:]
        acoes.append(('ok', f"Registro — {e['corpo']['registros'][s]}"))
        return (acoes, s, True)
    m = re.search('\\b(gastei|paguei|recebi|comprei)\\b(.*?)(\\d+(?:[.,]\\d{1,3})?)\\s*(mil\\b)?\\s*(reais?|conto[s]?|rupias?|idr|dolares?|usd)?', f)
    if m:
        verbo = m.group(1)
        valor = float(m.group(3).replace('.', '').replace(',', '.')) if ',' in m.group(3) or len(m.group(3).split('.')[-1]) == 3 else float(m.group(3).replace(',', '.'))
        if m.group(4):
            valor *= 1000
        moeda = m.group(5) or ''
        cambio = e.get('financas', {}).get('cambio', {})
        if moeda.startswith(('rupia', 'idr')):
            valor = round(valor / (cambio.get('IDR') or 3400), 2)
        elif moeda.startswith(('dolar', 'usd')):
            valor = round(valor * (cambio.get('USD') or 5.0), 2)
        resto = f[m.end():]
        md = re.search('(?:\\bem\\b|\\bno\\b|\\bna\\b|\\bnos\\b|\\bnas\\b|\\bcom\\b|\\bde\\b|\\bdo\\b|\\bda\\b|\\bpra\\b|\\bpara\\b)\\s+(.+)', resto)
        if not md:
            md = re.search('(?:\\bem\\b|\\bno\\b|\\bna\\b|\\bcom\\b|\\bde\\b|\\bdo\\b|\\bda\\b)?\\s*(.+?)\\s*(?:por)?\\s*$', m.group(2))
        desc = (md.group(1) if md else '').strip(' .,')
        if valor > 0 and desc:
            desc = desc[:1].upper() + desc[1:]
            tipo = 'receita' if verbo == 'recebi' else 'despesa'
            t = {'data': s, 'tipo': tipo, 'desc': desc, 'valor': valor}
            if tipo == 'despesa':
                CAT_KW = {'Alimentação': 'mercado|comida|almoc|jant|lanche|restaurante|ifood|acai|padaria|cafe|pizza|fruta|mc ?donald', 'Transporte': 'gasolina|combustivel|uber|grab|gojek|moto|taxi|passag|bilhete|voo', 'Moradia': 'aluguel|luz|energia|agua|internet|condominio|lavanderia|visto', 'Ferramentas': 'assinatura|chatgpt|claude|adobe|capcut|dominio|servidor|ferramenta|apple|google|eleven|kie'}
                t['cat'] = next((c for c, kw in CAT_KW.items() if re.search(kw, f)), 'Entretenimento')
            e.setdefault('financas', {}).setdefault('transacoes', []).append(t)
            vf = f'R${valor:,.2f}'.replace(',', '@').replace('.', ',').replace('@', '.')
            acoes.append(('ok' if tipo == 'receita' else 'no', f"{('+' if tipo == 'receita' else '−')}{vf} · {desc}" + (f" ({t.get('cat')})" if t.get('cat') else '')))
            return (acoes, s, True)
    m = re.search('adiciona\\s+(.+?)\\s+(?:no|na|ao)\\s+mercado', f)
    if m:
        itens = e['mercado']['itens']
        for nome in re.split('\\s*(?:,|\\be\\b)\\s*', frase[m.start(1):m.end(1)]):
            nome = nome.strip()
            if not nome:
                continue
            nome_fmt = nome[:1].upper() + nome[1:]
            if not any((norm(i['n']) == norm(nome) for i in itens)):
                itens.append({'n': nome_fmt, 'cat': 'Outros', 'ok': False})
            acoes.append(('ok', f'Mercado — {nome_fmt}'))
        return (acoes, s, True)
    m = re.search('comprei\\s+(?:o |a |os |as )?(.+)', f)
    if m:
        itens = e['mercado']['itens']
        tocou = False
        for nome in re.split('\\s*(?:,|\\be\\b)\\s*', m.group(1).rstrip('.')):
            alvo = norm(nome.strip())
            for i in itens:
                if not i['ok'] and (norm(i['n']) == alvo or alvo in norm(i['n']) or difflib.SequenceMatcher(None, alvo, norm(i['n'])).ratio() >= 0.75):
                    i['ok'] = True
                    acoes.append(('ok', f"Comprado — {i['n']}"))
                    tocou = True
                    break
        if tocou:
            return (acoes, s, True)
    m = re.search('\\bli\\b\\s+((?:1\\s+)?joao|proverbios|filipenses|mateus|marcos|lucas|genesis|apocalipse)\\s+(\\d+)', f)
    if m:
        alvo = re.sub('\\s+', ' ', f'{m.group(1)} {m.group(2)}').strip()
        idx = next((i for i, p in enumerate(PLANO_LEITURA) if norm(p) == alvo), None)
        if idx is not None:
            pl = e['devocional']['plano']
            if idx not in pl['feitos']:
                pl['feitos'].append(idx)
            pl['dia'] = max(pl['dia'], idx + 1)
            pl['ultimoDia'] = s
            acoes.append(('ok', f'Plano de leitura — dia {idx + 1}/{len(PLANO_LEITURA)}'))
            return (acoes, s, True)
    if re.search('devocional', f):
        dv = e['devocional']
        hreg = dv['historico'].setdefault(s, {})
        est = hreg.setdefault('estagios', [False] * 5)
        tocou = False
        for i, pat in ESTAGIO_KW.items():
            if re.search(pat, f):
                est[i] = True
                acoes.append(('ok', ESTAGIOS_DEVO[i].capitalize()))
                tocou = True
        if not tocou and re.search('fiz|completei|terminei', f):
            for i in range(5):
                est[i] = True
            acoes.append(('ok', 'Devocional completo'))
        return (acoes, s, True)
    m = re.search('(?:orei por|oracao de|ora(?:cao)? por)\\s+(.+)', f)
    if m:
        for cat, pat in CAT_ORACAO_KW.items():
            if re.search(pat, m.group(1)):
                o = e['devocional']['oracoes'].setdefault(s, {'cat': '', 'texto': ''})
                o['cat'] = cat
                acoes.append(('ok', f'Oração — {cat}'))
                return (acoes, s, True)
    m = re.search('(?:diario|salmo falou comigo|texto falou comigo)[:,]?\\s*(sobre\\s+)?(.+)', f)
    if m and re.search('devocional|salmo|falou comigo', f):
        txt = frase[m.start(2):].strip().rstrip('.')
        if txt:
            hreg = e['devocional']['historico'].setdefault(s, {})
            hreg['diario'] = txt[:1].upper() + txt[1:]
            acoes.append(('ok', 'Diário espiritual registrado'))
            return (acoes, s, True)
    if re.search('avalia', f):
        DIMS = {'trabalho': 'trabalho', 'dinheiro': 'dinheiro', 'saude': 'saude|corpo', 'sono': 'sono|energia', 'social': 'social', 'proposito': 'proposito'}
        NOMES = {'trabalho': 'Trabalho', 'dinheiro': 'Dinheiro', 'saude': 'Saúde e corpo', 'sono': 'Sono e energia', 'social': 'Vida social', 'proposito': 'Propósito'}
        mes = hoje.strftime('%Y-%m')
        aval = e.setdefault('aval', {})
        for did, pat in DIMS.items():
            m2 = re.search('(?:%s)\\D{0,10}?(\\d{1,2}(?:[.,]\\d)?)' % pat, f)
            if not m2:
                continue
            if mes not in aval:
                chaves = sorted(aval.keys())
                aval[mes] = dict(aval[chaves[-1]]) if chaves else {'trabalho': 8, 'dinheiro': 7, 'saude': 7.5, 'sono': 7.5, 'social': 7, 'proposito': 5}
            v = min(10.0, max(0.0, float(m2.group(1).replace(',', '.'))))
            aval[mes][did] = int(v) if v == int(v) else v
            acoes.append(('ok', f'{NOMES[did]} — {aval[mes][did]}'))
        return (acoes, s, True)
    PROM_KW = {'cafeina': 'cafein|\\bcafe\\b', 'cochilo': 'cochil|soneca|dormi de tarde|dormi a tarde', 'celular': 'celular|telefone|tela de manha', 'sistema': 'trabalho de sistema|sistema (?:so )?(?:depois|apos)|mexi no painel|automacao'}
    for hid, pat in HAB_KW.items():
        m = re.search(pat, f)
        if not m:
            continue
        antes = f[max(0, m.start() - 26):m.start()]
        neg = re.search('(\\bnao\\b|\\bsem\\b|exceto|menos|falhei)[^.,;]*$', antes)
        if neg and any((re.search(pt, antes[neg.start():]) for pt in PROM_KW.values())):
            neg = None
        set_hab(hid, not neg)
    if not acoes and re.search('\\bmarc\\w+|\\bfiz\\b|\\bfeito\\b', f):
        alvo = re.sub('\\b(marc\\w+|fiz|feito|hoje|ontem|anteontem|de|do|da|o|a|e)\\b', ' ', f)
        pedacos = [p for p in alvo.split() if len(p) > 2]
        for hb in e['habitos']:
            nome = norm(hb['n'])
            variantes = [nome, nome.replace(' ', '')] + nome.split()
            for p in pedacos:
                if any((difflib.SequenceMatcher(None, p, v).ratio() >= 0.72 or (len(p) > 4 and (p in v or v in p)) for v in variantes if len(v) > 2)):
                    set_hab(hb['id'], True)
                    break
    TARDE = 'depois das (?:4|16|quatro|dezesseis)|apos as (?:4|16)|\\bde tarde\\b|\\ba tarde\\b|\\bde noite\\b|\\ba noite\\b|\\bnoite\\b|(?:as|às) (?:1[6-9]|2[0-3]|cinco|seis|sete|oito|nove|dez)\\b'
    for pid, pat in PROM_KW.items():
        m = re.search(pat, f)
        if not m:
            continue
        antes = f[max(0, m.start() - 30):m.start()]
        cumpriu = re.search('\\b(sem|nao|zero|nenhum|nenhuma|cortei|evitei|segurei|cumpri)\\b[^.,;]*$', antes)
        furou = re.search('\\b(tomei|bebi|mexi|usei|peguei|fui|dormi|furei|quebrei|passei)\\b[^.,;]*$', antes)
        tardio = re.search(TARDE, f)
        if cumpriu:
            set_prom(pid, True)
        elif furou:
            if pid in ('cafeina', 'sistema') and (not tardio):
                continue
            set_prom(pid, False)
    m = re.search('(?:furei|quebrei|nao cumpri) (?:a )?promessa (?:d[eoa] )?(.+)', f)
    if m:
        alvo = m.group(1)
        for p in e.get('promessas', []):
            if difflib.SequenceMatcher(None, norm(p['n']), alvo).ratio() >= 0.6 or norm(p['n']) in alvo:
                set_prom(p['id'], False, sempre=True)
                break
    m = re.search('promessa nova[:,]?\\s+(.+)', f)
    if m:
        txt = frase[m.start(1):].strip().rstrip('.')
        pid = norm(txt).replace(' ', '-')[:24]
        if not any((p['id'] == pid for p in e.get('promessas', []))):
            e.setdefault('promessas', []).append({'id': pid, 'n': txt[:22], 'full': txt, 'o': 'falada'})
            reconhecido[0] += 1
            acoes.append(('ok', f'Promessa nova: {txt}'))
    m = re.search('(?:minha )?anti[- ]?visao (?:e|eh|:)\\s+(.+)', f)
    if m:
        e.setdefault('direcao', {})['anti'] = frase[m.start(1):].strip().rstrip('.')
        reconhecido[0] += 1
        acoes.append(('ok', 'Anti-visão registrada'))
    m = re.search('(?:minha )?visao (?:e|eh|:)\\s+(.+)', f)
    if m and (not re.search('anti[- ]?visao', f)):
        e.setdefault('direcao', {})['visao'] = frase[m.start(1):].strip().rstrip('.')
        reconhecido[0] += 1
        acoes.append(('ok', 'Visão registrada'))
    if re.search('dormi (as )?(23|no horario|cedo)|dormi certo', f):
        set_cx(0, True)
        set_hab('dormir', True)
    if re.search('nao dormi no horario|dormi tarde|perdi o horario de dormir', f):
        set_cx(0, False)
        set_hab('dormir', False)
    if re.search('acordei (as )?(7|sete)|acordei no horario|acordei cedo', f):
        set_cx(1, True)
        set_hab('acordar', True)
    if re.search('acordei tarde|perdi o horario de acordar', f):
        set_cx(1, False)
        set_hab('acordar', False)
    if re.search('\\btreinei\\b|fui (pra |a )?academia|fiz musculacao', f):
        set_cx(2, True)
        set_hab('treino', True)
    if re.search('bloco (protegido|das 9|de entrega)|protegi o bloco', f):
        set_cx(3, True)
        set_hab('trabalho', True)
    if re.search('publiquei|postei|subi o video|entrega (feita|publicada|saiu)|upei', f):
        set_cx(4, True)
        set_hab('trabalho', True)

    def livro_id():
        for lid, pat in LIVRO_KW.items():
            if re.search(pat, f):
                return lid
        for lid, (_, tot) in LIVROS.items():
            if 0 < e['estudo']['pg'].get(lid, 0) < tot:
                return lid
        return None
    m = re.search('li (\\d+) paginas?', f) or re.search('(\\d+) paginas? (?:hoje|ontem|lidas?)', f)
    if m:
        lid = livro_id()
        if lid:
            tit, tot = LIVROS[lid]
            e['estudo']['pg'][lid] = min(tot, e['estudo']['pg'].get(lid, 0) + int(m.group(1)))
            acoes.append(('ok', f"{tit} — pág. {e['estudo']['pg'][lid]}/{tot}"))
            set_hab('leitura', True)
    m = re.search('(?:estou|parei|to) na pagina (\\d+)', f)
    if m:
        lid = livro_id()
        if lid:
            tit, tot = LIVROS[lid]
            e['estudo']['pg'][lid] = min(tot, int(m.group(1)))
            acoes.append(('ok', f"{tit} — pág. {e['estudo']['pg'][lid]}/{tot}"))
    m = re.search('tarefa (?:mais dificil )?(?:de )?(amanha|hoje)?\\s*(?:e|eh|sera|vai ser|:)\\s+(.+)', f)
    if m:
        alvo = hoje if m.group(1) == 'hoje' else hoje + datetime.timedelta(days=1)
        txt = frase[m.start(2):].strip().rstrip('.')
        e['tarefas'][alvo.isoformat()] = txt[:1].upper() + txt[1:]
        quando = 'hoje' if m.group(1) == 'hoje' else 'amanhã'
        acoes.append(('ok', f"Tarefa de {quando}: {e['tarefas'][alvo.isoformat()]}"))
    m = re.search('(\\d+)\\s*(?:%|por cento)', f)
    if m and re.search('meta|livros|canais|monetiz|dinheiro|juntar|peso|quilos|kg', f):
        i = 0 if re.search('livro', f) else 1 if re.search('cana|monetiz', f) else 2 if re.search('dinheiro|juntar|100', f) else 3 if re.search('peso|quilo|kg|80', f) else -1
        if 0 <= i < len(e['metas']):
            e['metas'][i]['p'] = max(0, min(100, int(m.group(1))))
            acoes.append(('ok', f"{e['metas'][i]['n']} — {e['metas'][i]['p']}%"))
    m = re.match('(?:nota|anota|registra)[:,]?\\s+(.+)', f)
    if m:
        txt = frase[m.start(1):].strip()
        reg['nota'] = reg['nota'] + ' · ' + txt if reg.get('nota') else txt
        acoes.append(('ok', 'Nota do dia'))
    final = {}
    for t, n in acoes:
        final[n] = t
    acoes = [(t, n) for n, t in final.items()]
    if not acoes and (not reconhecido[0]):
        e['pendentes'].append({'t': datetime.datetime.now().isoformat(), 'q': frase})
        return ([], s, False)
    return (acoes, s, True)
