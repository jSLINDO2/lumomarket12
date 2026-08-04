import { useState, useEffect } from 'react'
import {
  ShieldCheck, Layers, Package as PackageIcon, Plus, Trash2, CheckCircle2,
  ChevronLeft, ChevronRight, Upload, AlertCircle, Star,
} from 'lucide-react'
import { GAMES, SUBCATEGORIAS, PLATAFORMAS_REDES_SOCIAIS, TIPOS_ITEM, PROCEDENCIAS } from '../../data/categoryTree.js'
import { useApp } from '../../context/AppContext.jsx'
import {
  createProduct, updateProduct, replaceProductVariants,
  fetchProductVariants, fetchPlatformFee, fetchPlanConfig, uploadProductImage,
} from '../../hooks/useSellerData.js'
import { verificarConteudo, mensagemConteudoInapropriado } from '../../lib/contentFilter.js'

const STEPS = [
  { id: 1, label: 'Tipo' },
  { id: 2, label: 'Detalhes' },
  { id: 3, label: 'Entrega' },
  { id: 4, label: 'Concluído' },
]

function formatPrice(value) {
  return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function emptyVariant() {
  return { nome: '', preco: '', estoque: '1', entrega_dados: '' }
}

const PLAN_LABELS = { prata: 'Prata', ouro: 'Ouro', diamante: 'Diamante' }

/**
 * Wizard de criação/edição de anúncio em 4 etapas, inspirado no fluxo
 * de marketplaces de referência (categoria → detalhes → entrega → concluído).
 * Reaproveitado tanto para criar um anúncio novo quanto editar um existente.
 */
export default function ProductWizard({ storeId, product, onClose, onSaved }) {
  const { session } = useApp()
  const isEditing = Boolean(product)
  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [feePercent, setFeePercent] = useState(9)
  const [plans, setPlans] = useState([])
  const [createdProductId, setCreatedProductId] = useState(null)
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(product?.imagem_url || null)

  const [form, setForm] = useState({
    categoria: product?.categoria || '',
    pais: product?.pais || 'Brasil',
    tipo_anuncio_raiz: product?.tipo_anuncio_raiz || '',
    jogo_nome: product?.jogo_nome || '',
    subcategoria: product?.subcategoria || '',
    plataforma: product?.plataforma || '',
    tipo_item: product?.tipo_item || '',
    procedencia: product?.procedencia || '',
    tem_recuperacao: product?.tem_recuperacao ?? null,
    plano: product?.plano || 'prata',
    modo_listagem: product?.modo_listagem || 'unica',
    titulo: product?.titulo || '',
    descricao: product?.descricao || '',
    preco: product?.preco != null ? String(product.preco) : '',
    estoque: product?.estoque != null ? String(product.estoque) : '1',
    entrega_tipo: product?.entrega_tipo || 'manual',
    entrega_dados: product?.entrega_dados || '',
  })
  const [variants, setVariants] = useState([emptyVariant()])

  useEffect(() => {
    fetchPlatformFee().then(setFeePercent)
    fetchPlanConfig().then(setPlans)
  }, [])

  useEffect(() => {
    if (isEditing && product.modo_listagem === 'multipla') {
      fetchProductVariants(product.id).then(({ data }) => {
        if (data.length > 0) {
          setVariants(data.map((v) => ({
            id: v.id,
            nome: v.nome,
            preco: String(v.preco),
            estoque: String(v.estoque),
            entrega_dados: v.entrega_dados || '',
          })))
        }
      })
    }
  }, [isEditing, product])

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function setVariantField(index, key, value) {
    setVariants((vs) => vs.map((v, i) => (i === index ? { ...v, [key]: value } : v)))
  }

  function addVariant() {
    setVariants((vs) => [...vs, emptyVariant()])
  }

  function removeVariant(index) {
    setVariants((vs) => vs.filter((_, i) => i !== index))
  }

  function canAdvanceFromStep1() {
    if (!form.tipo_anuncio_raiz) return false
    if (form.tipo_anuncio_raiz === 'jogos' && !form.jogo_nome) return false
    if (form.tipo_anuncio_raiz === 'outros') {
      if (!form.subcategoria) return false
      if (form.subcategoria === 'redes_sociais' && !form.plataforma) return false
    }
    if (!form.tipo_item) return false
    if (!form.procedencia) return false
    if (form.tem_recuperacao === null) return false
    return true
  }

  function canAdvanceFromStep2() {
    if (!form.titulo || !form.descricao) return false
    if (form.modo_listagem === 'unica') {
      return form.preco !== '' && Number(form.preco) > 0
    }
    return variants.length > 0 && variants.every((v) => v.nome && Number(v.preco) > 0)
  }

  function handleImageSelect(e) {
    const file = e.target.files?.[0]
    if (!file) return
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  async function handleSubmit() {
    setError('')

    // Verifica conteúdo inapropriado no título e descrição
    const checkTitulo = verificarConteudo(form.titulo)
    if (!checkTitulo.ok) {
      setError(mensagemConteudoInapropriado())
      return
    }
    const checkDescricao = verificarConteudo(form.descricao)
    if (!checkDescricao.ok) {
      setError(mensagemConteudoInapropriado())
      return
    }

    setSaving(true)

    const isMultipla = form.modo_listagem === 'multipla'
    // Em listagem múltipla, preco/estoque do produto pai refletem a
    // variação mais barata, só para exibição em listas/cards.
    const cheapestVariant = isMultipla
      ? variants.reduce((min, v) => (Number(v.preco) < Number(min.preco || Infinity) ? v : min), {})
      : null

    let imagemUrl = product?.imagem_url || null
    if (imageFile) {
      const { url, error: uploadError } = await uploadProductImage(session.user.id, imageFile)
      if (uploadError) {
        setError('Não foi possível enviar a imagem: ' + uploadError.message)
        setSaving(false)
        return
      }
      imagemUrl = url
    }

    // "categoria" (texto livre, coluna antiga) é derivada automaticamente
    // da árvore, para manter compatibilidade com filtros/vitrine que já
    // usam esse campo — sem precisar perguntar de novo ao vendedor.
    const categoriaDerivada = form.tipo_anuncio_raiz === 'jogos'
      ? form.jogo_nome
      : form.subcategoria === 'redes_sociais'
        ? form.plataforma
        : form.subcategoria

    const payload = {
      categoria: categoriaDerivada,
      pais: form.pais,
      tipo_anuncio_raiz: form.tipo_anuncio_raiz,
      jogo_nome: form.tipo_anuncio_raiz === 'jogos' ? form.jogo_nome : null,
      subcategoria: form.tipo_anuncio_raiz === 'outros' ? form.subcategoria : null,
      plataforma: form.subcategoria === 'redes_sociais' ? form.plataforma : null,
      tipo_item: form.tipo_item,
      procedencia: form.procedencia,
      tem_recuperacao: form.tem_recuperacao,
      modo_listagem: form.modo_listagem,
      plano: form.plano,
      titulo: form.titulo,
      descricao: form.descricao,
      preco: isMultipla ? Number(cheapestVariant?.preco || 0) : Number(form.preco),
      estoque: isMultipla
        ? variants.reduce((sum, v) => sum + Number(v.estoque || 0), 0)
        : Number(form.estoque),
      entrega_tipo: form.entrega_tipo,
      entrega_dados: isMultipla ? null : (form.entrega_dados || null),
      imagem_url: imagemUrl,
    }

    let productId = product?.id

    if (isEditing) {
      const { error } = await updateProduct(product.id, payload)
      if (error) {
        setError(error.message)
        setSaving(false)
        return
      }
    } else {
      const { data, error } = await createProduct(storeId, { ...payload, status: 'pendente' })
      if (error) {
        setError(error.message)
        setSaving(false)
        return
      }
      productId = data.id
      setCreatedProductId(data.id)
    }

    if (isMultipla) {
      const { error: variantError } = await replaceProductVariants(productId, variants)
      if (variantError) {
        setError(variantError.message)
        setSaving(false)
        return
      }
    }

    setSaving(false)
    setStep(4)
  }

  function handleFinish() {
    onSaved()
    onClose()
  }

  // A taxa exibida reflete o PLANO escolhido (Prata/Ouro/Diamante), não
  // mais a taxa fixa global — cada plano tem sua própria taxa percentual.
  const selectedPlan = plans.find((p) => p.plano === form.plano)
  const effectiveFeePercent = selectedPlan ? Number(selectedPlan.taxa_percentual) : feePercent

  const netAmount = form.modo_listagem === 'unica' && form.preco
    ? Number(form.preco) * (1 - effectiveFeePercent / 100)
    : null

  return (
    <div className="modal-overlay" onClick={step < 4 ? onClose : undefined}>
      <div className="modal-box wizard-box" onClick={(e) => e.stopPropagation()}>
        {step < 4 && (
          <>
            <h2 style={{ fontSize: 18, marginBottom: 4 }}>
              {isEditing ? 'Editar anúncio' : 'Criar anúncio'}
            </h2>
            <p className="text-secondary" style={{ fontSize: 13, marginBottom: 20 }}>
              Publique seu produto e alcance milhares de compradores.
            </p>

            <div className="wizard-steps">
              {STEPS.map((s) => (
                <div key={s.id} className={`wizard-step ${step === s.id ? 'active' : ''} ${step > s.id ? 'done' : ''}`}>
                  <span className="wizard-step-dot">{step > s.id ? <CheckCircle2 size={15} /> : s.id}</span>
                  <span className="wizard-step-label">{s.label}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {error && <div className="auth-error" style={{ marginBottom: 16 }}><AlertCircle size={15} /> {error}</div>}

        {step === 1 && (
          <StepType
            form={form} setField={setField}
            onNext={() => setStep(2)}
            canAdvance={canAdvanceFromStep1()}
          />
        )}

        {step === 2 && (
          <StepDetails
            form={form} setField={setField}
            variants={variants} setVariantField={setVariantField}
            addVariant={addVariant} removeVariant={removeVariant}
            feePercent={effectiveFeePercent} netAmount={netAmount}
            plans={plans}
            imagePreview={imagePreview} onImageSelect={handleImageSelect}
            onBack={() => setStep(1)}
            onNext={() => setStep(3)}
            canAdvance={canAdvanceFromStep2()}
          />
        )}

        {step === 3 && (
          <StepDelivery
            form={form} setField={setField}
            isMultipla={form.modo_listagem === 'multipla'}
            onBack={() => setStep(2)}
            onSubmit={handleSubmit}
            saving={saving}
          />
        )}

        {step === 4 && (
          <StepDone isEditing={isEditing} onFinish={handleFinish} />
        )}
      </div>
    </div>
  )
}

// ============================================================
// ETAPA 1 — TIPO
// ============================================================
function StepType({ form, setField, onNext, canAdvance }) {
  // Cada "passo" aqui é uma pergunta da árvore. Mostramos sempre a
  // pergunta atual mais um resumo compacto das já respondidas acima,
  // para o vendedor poder revisar/voltar sem perder o que já escolheu.
  return (
    <>
      <TreeChoiceGroup
        label="TIPO DE ANÚNCIO"
        options={[{ id: 'jogos', name: 'Jogos' }, { id: 'outros', name: 'Outros' }]}
        value={form.tipo_anuncio_raiz}
        onChange={(v) => {
          setField('tipo_anuncio_raiz', v)
          setField('jogo_nome', '')
          setField('subcategoria', '')
          setField('plataforma', '')
        }}
      />

      {form.tipo_anuncio_raiz === 'jogos' && (
        <TreeChoiceGroup
          label="JOGO"
          options={GAMES}
          value={form.jogo_nome}
          onChange={(v) => setField('jogo_nome', v)}
        />
      )}

      {form.tipo_anuncio_raiz === 'outros' && (
        <TreeChoiceGroup
          label="SUBCATEGORIA"
          options={SUBCATEGORIAS}
          value={form.subcategoria}
          onChange={(v) => {
            setField('subcategoria', v)
            setField('plataforma', '')
          }}
        />
      )}

      {form.tipo_anuncio_raiz === 'outros' && form.subcategoria === 'redes_sociais' && (
        <TreeChoiceGroup
          label="PLATAFORMA"
          options={PLATAFORMAS_REDES_SOCIAIS}
          value={form.plataforma}
          onChange={(v) => setField('plataforma', v)}
        />
      )}

      {/* A partir daqui, os dois caminhos (Jogos / Outros) convergem nas
          mesmas perguntas finais. */}
      {(form.tipo_anuncio_raiz === 'jogos' ? form.jogo_nome : (form.subcategoria && (form.subcategoria !== 'redes_sociais' || form.plataforma))) && (
        <>
          <TreeChoiceGroup
            label="TIPO DE ITEM"
            options={TIPOS_ITEM}
            value={form.tipo_item}
            onChange={(v) => setField('tipo_item', v)}
          />

          {form.tipo_item && (
            <TreeChoiceGroup
              label="PROCEDÊNCIA"
              options={PROCEDENCIAS}
              value={form.procedencia}
              onChange={(v) => setField('procedencia', v)}
            />
          )}

          {form.procedencia && (
            <TreeChoiceGroup
              label="DADOS DE RECUPERAÇÃO"
              options={[
                { id: 'sim', name: 'Possui dados de recuperação' },
                { id: 'nao', name: 'Não possui dados de recuperação' },
              ]}
              value={form.tem_recuperacao === null ? '' : (form.tem_recuperacao ? 'sim' : 'nao')}
              onChange={(v) => setField('tem_recuperacao', v === 'sim')}
            />
          )}
        </>
      )}

      <div className="wizard-section-title" style={{ marginTop: 22 }}><Layers size={14} /> TIPO DE LISTAGEM</div>
      <div className="wizard-option-grid">
        <button
          type="button"
          className={`wizard-option-card ${form.modo_listagem === 'unica' ? 'active' : ''}`}
          onClick={() => setField('modo_listagem', 'unica')}
        >
          <div className="wizard-option-icon"><ShieldCheck size={18} /></div>
          <strong>Listagem Única</strong>
          <span>Um produto com preço fixo e estoque definido.</span>
        </button>
        <button
          type="button"
          className={`wizard-option-card ${form.modo_listagem === 'multipla' ? 'active' : ''}`}
          onClick={() => setField('modo_listagem', 'multipla')}
        >
          <div className="wizard-option-icon"><PackageIcon size={18} /></div>
          <strong>Listagem Múltipla</strong>
          <span>Várias variações no mesmo anúncio, com preço e estoque individuais.</span>
        </button>
      </div>

      <div className="wizard-footer">
        <span className="text-tertiary" style={{ fontSize: 12.5 }}>
          {canAdvance ? '\u00A0' : 'Responda todas as perguntas para continuar'}
        </span>
        <button type="button" className="btn btn-primary" disabled={!canAdvance} onClick={onNext}>
          Próximo <ChevronRight size={15} />
        </button>
      </div>
    </>
  )
}

// ============================================================
// ETAPA 2 — DETALHES
// ============================================================
/**
 * Renderiza uma pergunta da árvore de categorização como uma fileira
 * de botões (chips), com o valor escolhido destacado. Usado em cada
 * nível da árvore (tipo, jogo, subcategoria, plataforma, etc).
 */
function TreeChoiceGroup({ label, options, value, onChange }) {
  return (
    <div style={{ marginTop: 18 }}>
      <div className="wizard-section-title">{label}</div>
      <div className="wizard-chip-row">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            className={`wizard-chip ${value === opt.id ? 'active' : ''}`}
            onClick={() => onChange(opt.id)}
          >
            {opt.name}
          </button>
        ))}
      </div>
    </div>
  )
}

function StepDetails({
  form, setField, variants, setVariantField, addVariant, removeVariant,
  feePercent, netAmount, plans, imagePreview, onImageSelect, onBack, onNext, canAdvance,
}) {
  const isMultipla = form.modo_listagem === 'multipla'

  return (
    <>
      <div className="wizard-section-title"><Star size={14} /> VISIBILIDADE</div>
      <p className="settings-hint" style={{ marginTop: 0, marginBottom: 12 }}>
        Define a visibilidade do anúncio e a taxa aplicada sobre cada venda.
      </p>
      <div className="wizard-plan-grid">
        {plans.map((p) => (
          <button
            key={p.plano}
            type="button"
            className={`wizard-plan-card wizard-plan-${p.plano} ${form.plano === p.plano ? 'active' : ''}`}
            onClick={() => setField('plano', p.plano)}
          >
            <strong className="wizard-plan-name">{PLAN_LABELS[p.plano] || p.plano}</strong>
            <span className="wizard-plan-desc">{p.descricao}</span>
            <span className="wizard-plan-fee">Taxa de {Number(p.taxa_percentual).toFixed(2).replace('.', ',')}%</span>
          </button>
        ))}
      </div>

      <div className="wizard-section-title" style={{ marginTop: 22 }}><Layers size={14} /> DETALHES DO ANÚNCIO</div>

      <div style={{ marginBottom: 14 }}>
        <label className="field-label">Título do anúncio</label>
        <input
          className="input"
          placeholder="Ex: Conta Instagram BR — Nicho moda, 20k seguidores"
          value={form.titulo}
          onChange={(e) => setField('titulo', e.target.value)}
        />
      </div>

      <div style={{ marginBottom: 14 }}>
        <label className="field-label">Descrição</label>
        <textarea
          className="input" rows={4}
          placeholder="Descreva o histórico, recursos e diferenciais"
          value={form.descricao}
          onChange={(e) => setField('descricao', e.target.value)}
        />
      </div>

      {!isMultipla ? (
        <div style={{ marginBottom: 14 }}>
          <div className="modal-grid-2">
            <div>
              <label className="field-label">Preço (R$)</label>
              <input
                className="input" type="number" step="0.01" placeholder="0,00"
                value={form.preco} onChange={(e) => setField('preco', e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">Estoque</label>
              <input
                className="input" type="number" min="0" placeholder="1"
                value={form.estoque} onChange={(e) => setField('estoque', e.target.value)}
              />
            </div>
          </div>
          {netAmount !== null && (
            <p className="wizard-fee-note">
              Você receberá {formatPrice(netAmount)} (após taxa de {feePercent}%)
            </p>
          )}
        </div>
      ) : (
        <div style={{ marginBottom: 14 }}>
          <div className="wizard-variants-header">
            <label className="field-label" style={{ marginBottom: 0 }}>Variações do anúncio</label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={addVariant}>
              <Plus size={14} /> Adicionar variação
            </button>
          </div>
          {variants.map((v, i) => {
            const net = v.preco ? Number(v.preco) * (1 - feePercent / 100) : null
            return (
              <div className="wizard-variant-card" key={i}>
                <div className="wizard-variant-card-top">
                  <span className="text-tertiary" style={{ fontSize: 12 }}>Variação {i + 1}</span>
                  {variants.length > 1 && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeVariant(i)}>
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
                <input
                  className="input" placeholder="Nome da variação (ex: Conta 2k seguidores)"
                  value={v.nome} onChange={(e) => setVariantField(i, 'nome', e.target.value)}
                  style={{ marginBottom: 8 }}
                />
                <div className="modal-grid-2">
                  <input
                    className="input" type="number" step="0.01" placeholder="Preço (R$)"
                    value={v.preco} onChange={(e) => setVariantField(i, 'preco', e.target.value)}
                  />
                  <input
                    className="input" type="number" min="0" placeholder="Estoque"
                    value={v.estoque} onChange={(e) => setVariantField(i, 'estoque', e.target.value)}
                  />
                </div>
                {net !== null && (
                  <p className="wizard-fee-note">Você receberá {formatPrice(net)} (após taxa de {feePercent}%)</p>
                )}
              </div>
            )
          })}
        </div>
      )}

      <div className="wizard-section-title"><Upload size={14} /> IMAGEM DE CAPA</div>
      <label className="settings-file-drop wizard-image-drop" style={{ marginBottom: 4 }}>
        {imagePreview ? (
          <img src={imagePreview} alt="Pré-visualização" className="wizard-image-preview" />
        ) : (
          <>
            <Upload size={18} className="text-tertiary" />
            <span>Clique para selecionar uma imagem</span>
          </>
        )}
        <input
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={onImageSelect}
        />
      </label>
      <p className="settings-hint" style={{ marginBottom: 18 }}>
        JPG, PNG ou WEBP — recomendado 800×600px ou maior, até 10MB.
      </p>

      <div className="wizard-footer">
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          <ChevronLeft size={15} /> Anterior
        </button>
        <button type="button" className="btn btn-primary" disabled={!canAdvance} onClick={onNext}>
          Próximo <ChevronRight size={15} />
        </button>
      </div>
    </>
  )
}

// ============================================================
// ETAPA 3 — ENTREGA
// ============================================================
function StepDelivery({ form, setField, isMultipla, onBack, onSubmit, saving }) {
  const isAutomatica = form.entrega_tipo === 'automatica'

  return (
    <>
      <div className="wizard-section-title"><Upload size={14} /> MÉTODO DE ENTREGA</div>

      <div className="wizard-toggle-row" onClick={() => setField('entrega_tipo', isAutomatica ? 'manual' : 'automatica')}>
        <div>
          <strong>Entrega Automática</strong>
          <p className="settings-hint" style={{ marginTop: 2 }}>
            Os dados de acesso são liberados automaticamente assim que o pagamento é confirmado.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isAutomatica}
          className={`settings-switch ${isAutomatica ? 'on' : ''}`}
          onClick={(e) => { e.stopPropagation(); setField('entrega_tipo', isAutomatica ? 'manual' : 'automatica') }}
        >
          <span className="settings-switch-knob" />
        </button>
      </div>

      {isAutomatica ? (
        isMultipla ? (
          <div className="auth-error" style={{ alignItems: 'flex-start', marginTop: 14 }}>
            <AlertCircle size={15} style={{ marginTop: 2 }} />
            <span>
              Em listagem múltipla, configure os dados de entrega de cada variação na etapa anterior
              (campo de credenciais por variação chega em breve). Por ora, use entrega manual para anúncios
              com várias variações.
            </span>
          </div>
        ) : (
          <div style={{ marginTop: 14 }}>
            <label className="field-label">Dados de acesso (login, senha, e-mail vinculado...)</label>
            <textarea
              className="input" rows={4}
              placeholder="Essas informações só são reveladas ao comprador após a confirmação do pagamento."
              value={form.entrega_dados}
              onChange={(e) => setField('entrega_dados', e.target.value)}
            />
          </div>
        )
      ) : (
        <div className="settings-hint" style={{ marginTop: 14, padding: 14, background: 'var(--warning-soft)', borderRadius: 'var(--radius-sm)' }}>
          Você precisará entregar os dados de acesso manualmente através do chat, após a confirmação do pagamento.
        </div>
      )}

      <div className="wizard-footer">
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          <ChevronLeft size={15} /> Anterior
        </button>
        <button type="button" className="btn btn-primary" disabled={saving} onClick={onSubmit}>
          {saving ? 'Publicando...' : 'Publicar Anúncio'} <ChevronRight size={15} />
        </button>
      </div>
    </>
  )
}

// ============================================================
// ETAPA 4 — CONCLUÍDO
// ============================================================
function StepDone({ isEditing, onFinish }) {
  return (
    <div style={{ textAlign: 'center', padding: '20px 0' }}>
      <div className="wizard-done-icon"><CheckCircle2 size={36} /></div>
      <h2 style={{ fontSize: 19, marginTop: 16, marginBottom: 6 }}>
        {isEditing ? 'Alterações salvas!' : 'Anúncio enviado!'}
      </h2>
      <p className="text-secondary" style={{ fontSize: 13.5, marginBottom: 24 }}>
        {isEditing
          ? 'Suas alterações já estão refletidas no anúncio.'
          : 'Seu anúncio foi enviado para análise. Assim que for aprovado pela nossa equipe, ele aparece para os compradores.'}
      </p>
      <button type="button" className="btn btn-primary" onClick={onFinish}>Concluir</button>
    </div>
  )
}
