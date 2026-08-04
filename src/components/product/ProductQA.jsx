import { useState } from 'react'
import { Send, Trash2 } from 'lucide-react'
import { useApp } from '../../context/AppContext.jsx'
import { useProductQuestions, askQuestion, answerQuestion, deleteQuestion } from '../../hooks/useProductQuestions.js'
import Avatar from '../ui/Avatar.jsx'
import { verificarConteudo, mensagemConteudoInapropriado } from '../../lib/contentFilter.js'

// Formata tempo relativo: "há X min", "há X horas", "há X dias"
function tempoRelativo(date) {
  const diff = Math.floor((Date.now() - new Date(date)) / 1000)
  if (diff < 60) return 'agora mesmo'
  if (diff < 3600) return `há ${Math.floor(diff / 60)} min`
  if (diff < 86400) return `há ${Math.floor(diff / 3600)} hora${Math.floor(diff / 3600) > 1 ? 's' : ''}`
  const dias = Math.floor(diff / 86400)
  return `há ${dias} dia${dias > 1 ? 's' : ''}`
}

// Tempo entre pergunta e resposta: "após X min", "após X horas", "após X dias"
function tempoAposPergunta(perguntaDate, respostaDate) {
  const diff = Math.floor((new Date(respostaDate) - new Date(perguntaDate)) / 1000)
  if (diff < 60) return 'em segundos'
  if (diff < 3600) return `após ${Math.floor(diff / 60)} min`
  if (diff < 86400) return `após ${Math.floor(diff / 3600)} hora${Math.floor(diff / 3600) > 1 ? 's' : ''}`
  const dias = Math.floor(diff / 86400)
  return `após ${dias === 1 ? 'um dia' : `${dias} dias`}`
}

export default function ProductQA({ productId, storeId, isOwner, storeInfo }) {
  const { session, isLoggedIn } = useApp()
  const { questions, loading, reload } = useProductQuestions(productId)
  const [newQuestion, setNewQuestion] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  async function handleAsk(e) {
    e.preventDefault()
    if (!newQuestion.trim() || !session?.user) return

    const check = verificarConteudo(newQuestion.trim())
    if (!check.ok) {
      setError(mensagemConteudoInapropriado())
      return
    }

    setError('')
    setSending(true)
    const { error } = await askQuestion({
      productId,
      storeId,
      authorId: session.user.id,
      pergunta: newQuestion,
    })
    setSending(false)
    if (error) {
      setError('Não foi possível enviar sua pergunta. Tente novamente.')
      return
    }
    setNewQuestion('')
    reload()
  }

  async function handleDelete(id) {
    const { error } = await deleteQuestion(id)
    if (!error) reload()
  }

  return (
    <div className="product-qa-new card">

      {/* Lista de perguntas */}
      {loading ? (
        <p className="text-secondary" style={{ fontSize: 13.5 }}>Carregando perguntas...</p>
      ) : questions.length === 0 ? (
        <p className="text-secondary" style={{ fontSize: 13.5, textAlign: 'center', padding: '20px 0' }}>
          Ainda não há perguntas sobre este produto. Seja o primeiro a perguntar.
        </p>
      ) : (
        <div className="qa-list">
          {questions.map((q) => (
            <QuestionItem
              key={q.id}
              question={q}
              storeInfo={storeInfo}
              isOwner={isOwner}
              canDelete={isOwner || q.author_id === session?.user?.id}
              onAnswered={reload}
              onDelete={() => handleDelete(q.id)}
            />
          ))}
        </div>
      )}

      {/* Faça uma pergunta */}
      <div className="qa-form-section">
        <h3 className="qa-form-title">FAÇA UMA PERGUNTA</h3>
        {isLoggedIn ? (
          <form onSubmit={handleAsk} className="qa-form">
            <textarea
              placeholder="Digite sua pergunta aqui."
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              maxLength={500}
              rows={4}
              className="qa-form-input"
            />
            {error && <p style={{ color: 'var(--danger)', fontSize: 12.5, marginTop: 8 }}>{error}</p>}
            <div className="qa-form-footer">
              <p className="qa-form-warning">
                <strong style={{ color: '#fbbf24' }}>ATENÇÃO:</strong> Não é permitido enviar contatos externos como WhatsApp, Discord, Facebook, Instagram, E-mail e semelhantes.
              </p>
              <button type="submit" className="btn btn-primary" disabled={!newQuestion.trim() || sending}>
                {sending ? 'Enviando...' : 'Perguntar'}
              </button>
            </div>
          </form>
        ) : (
          <p className="text-secondary" style={{ fontSize: 13, marginTop: 12 }}>
            <a href="/login" style={{ color: 'var(--blue-primary)', fontWeight: 600 }}>Entre na sua conta</a> para fazer uma pergunta sobre este produto.
          </p>
        )}
      </div>
    </div>
  )
}

function QuestionItem({ question, storeInfo, isOwner, canDelete, onAnswered, onDelete }) {
  const [answering, setAnswering] = useState(false)
  const [answerText, setAnswerText] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmitAnswer(e) {
    e.preventDefault()
    if (!answerText.trim()) return
    setSaving(true)
    const { error } = await answerQuestion(question.id, answerText)
    setSaving(false)
    if (!error) {
      setAnswering(false)
      setAnswerText('')
      onAnswered()
    }
  }

  return (
    <div className="qa-item">
      {/* Pergunta */}
      <div className="qa-message">
        <Avatar
          src={question.profiles?.avatar_url}
          alt={question.profiles?.nome}
          size={44}
          className="qa-avatar"
        />
        <div className="qa-message-content">
          <div className="qa-message-header">
            <span className="qa-author-name">{question.profiles?.nome || 'Usuário'}</span>
            <span className="qa-time">{tempoRelativo(question.created_at)}</span>
            {canDelete && (
              <button className="qa-delete-btn" onClick={onDelete} aria-label="Excluir pergunta">
                <Trash2 size={13} />
              </button>
            )}
          </div>
          <p className="qa-message-text">{question.pergunta}</p>
        </div>
      </div>

      {/* Resposta */}
      {question.resposta ? (
        <div className="qa-message qa-message-answer">
          <Avatar
            src={storeInfo?.avatar_url}
            alt={storeInfo?.nome_loja}
            size={44}
            className="qa-avatar"
          />
          <div className="qa-message-content">
            <div className="qa-message-header">
              <span className="qa-author-name qa-author-seller">{storeInfo?.nome_loja || 'Vendedor'}</span>
              <span className="qa-badge-seller">Vendedor</span>
              <span className="qa-time">
                {question.resposta_created_at
                  ? tempoAposPergunta(question.created_at, question.resposta_created_at)
                  : tempoRelativo(question.updated_at || question.created_at)
                }
              </span>
            </div>
            <p className="qa-message-text">{question.resposta}</p>
          </div>
        </div>
      ) : isOwner ? (
        answering ? (
          <form className="qa-answer-form" onSubmit={handleSubmitAnswer}>
            <textarea
              placeholder="Escreva sua resposta..."
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              rows={2}
              maxLength={500}
              className="qa-form-input"
            />
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={!answerText.trim() || saving}>
                {saving ? 'Salvando...' : 'Responder'}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAnswering(false)}>
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <div style={{ marginLeft: 60 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setAnswering(true)}>
              Responder
            </button>
          </div>
        )
      ) : (
        <p className="qa-pending">Aguardando resposta do vendedor.</p>
      )}
    </div>
  )
}
