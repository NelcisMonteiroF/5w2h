import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { sbFetch } from '../../services/supabase'
import { Janela } from '../ui/Janela'
import { Icon } from '../ui/Icon'
import { CampoTitulo } from '../ui/CampoTitulo'
import base from '../planejador/TarefaModal.module.css'
import s from './ProjetoCompartilhar.module.css'

/* Link do projeto para o cliente: aberto ou com senha, e só com o que for marcado aqui */
const VE = [
  ['descricao', 'Descrição', 'O texto do projeto'],
  ['metas', 'Metas e valores', 'Inclusive em reais'],
  ['quem', 'Quem faz', 'Nome de cada responsável'],
  ['atrasos', 'Atrasos', 'Marca o que passou do prazo'],
]
const PADRAO = { descricao: true, metas: false, quem: false, atrasos: false }
const gerar = () => {
  const L = 'abcdefghjkmnpqrstuvwxyz23456789'
  return Array.from(crypto.getRandomValues(new Uint32Array(8)), n => L[n % L.length]).join('')
}

export function ProjetoCompartilhar({ projeto, onClose }) {
  const { token } = useAuth()
  const [tela, setTela] = useState('abrindo')
  const [link, setLink] = useState(null)
  const [para, setPara] = useState('')
  const [comSenha, setComSenha] = useState(false)
  const [senha, setSenha] = useState('')
  const [ve, setVe] = useState(PADRAO)
  const [erro, setErro] = useState('')
  const [indo, setIndo] = useState(false)
  const [copiado, setCopiado] = useState(false)
  const id = projeto?.id

  const chamar = corpo => sbFetch('/api/projeto/link', { method: 'POST', body: JSON.stringify({ projeto: id, ...corpo }) }, token)
  function usar(l) {
    setLink(l)
    if (l) { setPara(l.para || ''); setComSenha(l.senha); setVe({ ...PADRAO, ...l.mostra }) }
    setTela(l ? 'pronto' : 'config')
  }
  useEffect(() => {
    if (!id) return
    setTela('abrindo'); setLink(null); setSenha(''); setErro(''); setComSenha(false); setVe(PADRAO); setCopiado(false)
    setPara(projeto.empresas?.nome || '')
    chamar({ acao: 'ver' }).then(r => usar(r.link)).catch(e => { setErro(e.message); setTela('config') })
  }, [id]) // eslint-disable-line

  async function fazer(corpo, depois) {
    setIndo(true); setErro('')
    try { const r = await chamar(corpo); usar(r.link); depois?.(r.link) } catch (e) { setErro(e.message || 'Não foi possível agora. Tente de novo.') } finally { setIndo(false) }
  }
  function salvar() {
    if (comSenha && !link?.senha && senha.length < 4) { setErro('Crie uma senha de 4 caracteres ou mais.'); return }
    if (comSenha && senha && senha.length < 4) { setErro('A senha precisa de 4 caracteres ou mais.'); return }
    fazer({ acao: 'salvar', para, comSenha, senha: comSenha ? senha : '', mostra: ve })
  }
  const texto = () => `Acompanhe o andamento do projeto ${projeto.nome}:\n\n${link.url}${link.senha && senha ? `\n\nSenha: ${senha}` : ''}`
  async function copiar() {
    try { await navigator.clipboard.writeText(link.senha && senha ? texto() : link.url); setCopiado(true); setTimeout(() => setCopiado(false), 1800) }
    catch { setErro('O navegador não deixou copiar. Selecione o link e use Ctrl+C.') }
  }

  if (!projeto) return null
  const pronto = tela === 'pronto' && link
  const visto = link?.visitas ? `Aberto ${link.visitas} ${link.visitas === 1 ? 'vez' : 'vezes'}, a última em ${new Date(link.ultima).toLocaleDateString('pt-BR')}` : 'O cliente ainda não abriu'

  return (
    <Janela aberto onClose={onClose} forma={pronto ? 'escopo' : 'editar'} kicker={projeto.nome}
      titulo={pronto ? 'Link do cliente' : link ? 'Mudar o link' : 'Compartilhar projeto'}
      acoes={pronto ? [
        <button key="c" type="button" onClick={copiar}>{copiado ? 'Copiado' : 'Copiar'}</button>,
        <button key="w" type="button" className={base.principal} onClick={() => window.open('https://wa.me/?text=' + encodeURIComponent(texto()), '_blank', 'noopener')}>Enviar no WhatsApp</button>,
      ] : [
        <button key="v" type="button" onClick={() => link ? usar(link) : onClose()}>{link ? 'Voltar' : 'Cancelar'}</button>,
        <button key="s" type="button" className={base.principal} onClick={salvar} disabled={indo || tela === 'abrindo'}>{indo ? 'Salvando…' : link ? 'Salvar' : 'Criar o link'}</button>,
      ]}>
      {pronto ? <>
        <div className={s.link}><output>{link.url.replace('https://', '')}</output></div>
        <p className={s.nota}>{link.senha ? (senha ? <>Abre com a senha <b>{senha}</b>. Anote: ela não aparece de novo.</> : 'Abre com a senha que você criou.') : 'Aberto: quem tiver o link vê.'} {visto}.</p>
        <div className={s.linhas}>
          <button type="button" onClick={() => window.open(link.url, '_blank', 'noopener')}><b>Ver como o cliente</b><Icon name="dir" size={16} /></button>
          <button type="button" onClick={() => { setErro(''); setTela('config') }}><b>Mudar a senha e o que aparece</b><Icon name="dir" size={16} /></button>
          <button type="button" disabled={indo} onClick={() => fazer({ acao: 'trocar' })}><b>Trocar o link</b><small>O atual para de funcionar</small></button>
          <button type="button" disabled={indo} onClick={() => fazer({ acao: 'desligar' })}><b>Desligar o link</b><small>Ninguém mais abre</small></button>
        </div>
      </> : tela === 'abrindo' ? <div className={s.espera}><div className="spinner" /></div> : <>
        <label className={s.rot} htmlFor="link-para">Para quem é</label>
        <div className={s.campo}><CampoTitulo id="link-para" value={para} onChange={e => setPara(e.target.value)} maxLength={80} placeholder="Nome do cliente (opcional)" /></div>

        <span className={s.rot}>Quem abre</span>
        <div className={base.segmento} style={{ gridTemplateColumns: '1fr 1fr' }} role="radiogroup" aria-label="Quem abre">
          <button type="button" role="radio" aria-checked={!comSenha} className={!comSenha ? base.segOn : ''} onClick={() => { setComSenha(false); setErro('') }}>Quem tiver o link</button>
          <button type="button" role="radio" aria-checked={comSenha} className={comSenha ? base.segOn : ''} onClick={() => { setComSenha(true); setErro(''); if (!senha && !link?.senha) setSenha(gerar()) }}>Só com senha</button>
        </div>
        {comSenha && (
          <div className={`${s.campo} ${s.senha}`}>
            <input value={senha} onChange={e => { setSenha(e.target.value); setErro('') }} maxLength={60} autoComplete="off" spellCheck={false} aria-label="Senha do link"
              placeholder={link?.senha ? 'Manter a senha atual' : 'Senha'} />
            <button type="button" onClick={() => { setSenha(gerar()); setErro('') }}>Gerar outra</button>
          </div>
        )}

        <span className={s.rot}>O cliente vê, além do andamento</span>
        <ul className={s.ve}>
          {VE.map(([k, nome, dica]) => (
            <li key={k}><button type="button" role="checkbox" aria-checked={!!ve[k]} onClick={() => setVe(v => ({ ...v, [k]: !v[k] }))}>
              <i><Icon name="check" size={12} /></i><b>{nome}</b><small>{dica}</small>
            </button></li>
          ))}
        </ul>
      </>}
      {erro && <p className={base.erro}>{erro}</p>}
    </Janela>
  )
}
