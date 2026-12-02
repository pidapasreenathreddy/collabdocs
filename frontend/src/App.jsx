
import { useEffect, useRef, useState } from 'react'

import {
  FileText,
  Plus,
  Upload,
  Users,
  Share2,
  Trash2,
  CheckCircle2,
  CloudUpload,
  AlertCircle,
  X,
  FolderOpen,
  Search,
  RefreshCw,
} from 'lucide-react'

import DocumentEditor from './components/DocumentEditor'
import { api, getErrorMessage } from './services/api'
import './App.css'


export default function App() {
  const [users, setUsers] = useState([])
  const [userId, setUserId] = useState(
    Number(localStorage.getItem('collabdocs-user')) || 1
  )

  const [documents, setDocuments] = useState([])
  const [selected, setSelected] = useState(null)
  const [title, setTitle] = useState('')
  const [saveStatus, setSaveStatus] = useState('saved')
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [busy, setBusy] = useState(false)

  const [showShare, setShowShare] = useState(false)
  const [shares, setShares] = useState([])
  const [recipient, setRecipient] = useState('')
  const [permission, setPermission] = useState('editor')

  const fileInput = useRef(null)
  const saveTimer = useRef(null)
  const pendingSave = useRef(null)
  const saveQueue = useRef(Promise.resolve())
  const savingCount = useRef(0)

  const currentUser = users.find(
    (user) => user.id === userId
  )

  const editable = selected &&
    selected.permission !== 'viewer'


  useEffect(() => {
    api.getUsers()
      .then(setUsers)
      .catch((err) => setError(getErrorMessage(err)))
  }, [])


  useEffect(() => {
    let cancelled = false

    api.getDocuments(userId)
      .then((data) => {
        if (!cancelled) setDocuments(data)
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getErrorMessage(err))
        }
      })

    return () => {
      cancelled = true
    }
  }, [userId])


  useEffect(() => {
    function beforeUnload(event) {
      if (pendingSave.current || savingCount.current > 0) {
        event.preventDefault()
        event.returnValue = ''
      }
    }

    window.addEventListener('beforeunload', beforeUnload)

    return () => {
      window.removeEventListener(
        'beforeunload',
        beforeUnload
      )
    }
  }, [])


  function openDocument(document) {
    setSelected(document)
    setTitle(document.title)
    setSaveStatus('saved')
    setError('')
  }


  async function refreshDocuments() {
    const data = await api.getDocuments(userId)
    setDocuments(data)
  }


  function flushSave() {
    clearTimeout(saveTimer.current)

    const pending = pendingSave.current

    if (!pending) {
      return saveQueue.current
    }

    pendingSave.current = null
    savingCount.current += 1
    setSaveStatus('saving')

    const request = saveQueue.current
      .catch(() => {})
      .then(() =>
        api.updateDocument(
          pending.userId,
          pending.documentId,
          pending.data
        )
      )
      .then((updated) => {
        setDocuments((previous) =>
          previous.map((doc) =>
            doc.id === updated.id ? updated : doc
          )
        )

        setSelected((previous) =>
          previous?.id === updated.id
            ? { ...previous, ...updated }
            : previous
        )

        setError('')

        if (!pendingSave.current) {
          setSaveStatus('saved')
        }

        return updated
      })
      .catch((err) => {
        const newer = pendingSave.current

        pendingSave.current = {
          ...pending,
          data: {
            ...pending.data,
            ...(newer?.data || {}),
          },
        }

        setSaveStatus('error')
        setError(getErrorMessage(err))

        throw err
      })
      .finally(() => {
        savingCount.current -= 1
      })

    saveQueue.current = request

    return request
  }


  function scheduleSave(data) {
    if (!selected || !editable) return

    pendingSave.current = {
      userId,
      documentId: selected.id,
      data: {
        ...(pendingSave.current?.data || {}),
        ...data,
      },
    }

    setSaveStatus('unsaved')

    clearTimeout(saveTimer.current)

    saveTimer.current = setTimeout(() => {
      flushSave().catch(() => {})
    }, 800)
  }


  async function runAction(action) {
    if (busy) return

    setBusy(true)
    setError('')

    try {
      await flushSave()
      await action()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }


  async function selectDocument(documentId) {
    await runAction(async () => {
      const document = await api.getDocument(
        userId,
        documentId
      )

      openDocument(document)
    })
  }


  async function createDocument() {
    await runAction(async () => {
      const document = await api.createDocument(
        userId,
        'Untitled Document'
      )

      await refreshDocuments()
      openDocument(document)
    })
  }


  async function switchUser(nextUser) {
    await runAction(async () => {
      setSelected(null)
      setTitle('')
      setDocuments([])
      setShowShare(false)
      setUserId(nextUser)

      localStorage.setItem(
        'collabdocs-user',
        String(nextUser)
      )
    })
  }


  async function handleImport(event) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) return

    if (!/\.(txt|md)$/i.test(file.name)) {
      setError('Please select a TXT or Markdown file.')
      return
    }

    if (file.size > 1000000) {
      setError('File size must not exceed 1 MB.')
      return
    }

    await runAction(async () => {
      const document = await api.importDocument(
        userId,
        file
      )

      await refreshDocuments()
      openDocument(document)
    })
  }


  async function handleDelete() {
    if (!selected) return

    const confirmed = window.confirm(
      `Delete "${selected.title}" permanently?`
    )

    if (!confirmed) return

    await runAction(async () => {
      await api.deleteDocument(userId, selected.id)

      setSelected(null)
      setTitle('')

      await refreshDocuments()
    })
  }


  async function openShareDialog() {
    await runAction(async () => {
      const data = await api.getShares(
        userId,
        selected.id
      )

      setShares(data)
      setRecipient('')
      setPermission('editor')
      setShowShare(true)
    })
  }


  async function handleShare(event) {
    event.preventDefault()

    if (!recipient) return

    await runAction(async () => {
      await api.shareDocument(
        userId,
        selected.id,
        Number(recipient),
        permission
      )

      const data = await api.getShares(
        userId,
        selected.id
      )

      setShares(data)
      setRecipient('')
    })
  }


  async function revokeAccess(recipientId) {
    await runAction(async () => {
      await api.revokeShare(
        userId,
        selected.id,
        recipientId
      )

      const data = await api.getShares(
        userId,
        selected.id
      )

      setShares(data)
    })
  }


  const filteredDocuments = documents.filter(
    (document) =>
      document.title.toLowerCase().includes(
        search.toLowerCase()
      )
  )

  const ownedDocuments = filteredDocuments.filter(
    (document) => document.permission === 'owner'
  )

  const sharedDocuments = filteredDocuments.filter(
    (document) => document.permission !== 'owner'
  )


  function renderDocument(document) {
    return (
      <button
        key={document.id}
        className={
          `document-item ${
            selected?.id === document.id
              ? 'selected'
              : ''
          }`
        }
        disabled={busy}
        onClick={() => selectDocument(document.id)}
      >
        <FileText size={19} />

        <div className="document-item-info">
          <strong>{document.title}</strong>

          <small>
            {document.permission === 'owner'
              ? 'Owned by you'
              : `${document.owner_name} · ${document.permission}`}
          </small>
        </div>
      </button>
    )
  }


  return (
    <div className="app-shell">

      <header className="topbar">

        <div className="brand">
          <div className="brand-logo">
            <FileText size={23} />
          </div>

          <div>
            <h1>CollabDocs</h1>
            <span>Team workspace</span>
          </div>
        </div>

        <div className="account">
          <span className="demo-label">Demo workspace</span>

          <div className="avatar">
            {currentUser?.name?.[0] || 'U'}
          </div>

          <select
            aria-label="Switch demo user"
            value={userId}
            disabled={busy}
            onChange={(event) =>
              switchUser(Number(event.target.value))
            }
          >
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        </div>

      </header>


      <div className="app-body">

        <aside className="sidebar">

          <div className="sidebar-actions">

            <button
              className="primary-button"
              disabled={busy}
              onClick={createDocument}
            >
              <Plus size={19} />
              New document
            </button>

            <button
              className="secondary-button"
              disabled={busy}
              onClick={() => fileInput.current.click()}
            >
              <Upload size={17} />
              Import file
            </button>

            <input
              type="file"
              ref={fileInput}
              accept=".txt,.md"
              hidden
              onChange={handleImport}
            />

            <p className="upload-hint">
              TXT or Markdown · Max 1 MB
            </p>

          </div>


          <div className="search-box">

            <Search size={17} />

            <input
              placeholder="Search documents..."
              aria-label="Search documents"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />

          </div>


          <div className="section-heading">
            <FolderOpen size={16} />
            MY DOCUMENTS

            <span>{ownedDocuments.length}</span>
          </div>

          <div className="document-list">
            {ownedDocuments.map(renderDocument)}

            {!ownedDocuments.length && (
              <p className="empty-list">
                No owned documents
              </p>
            )}
          </div>


          <div className="section-heading">
            <Users size={16} />
            SHARED WITH ME

            <span>{sharedDocuments.length}</span>
          </div>

          <div className="document-list">
            {sharedDocuments.map(renderDocument)}

            {!sharedDocuments.length && (
              <p className="empty-list">
                No shared documents
              </p>
            )}
          </div>

          <button
            className="refresh-button"
            disabled={busy}
            onClick={() =>
              runAction(refreshDocuments)
            }
          >
            <RefreshCw size={15} />
            Refresh documents
          </button>

          <div className="sidebar-footer">
            CollabDocs · Team productivity
          </div>

        </aside>


        <main className="main-content">

          {error && (
            <div className="error-banner" role="alert">
              <AlertCircle size={19} />

              <span>{error}</span>

              {saveStatus === 'error' && (
                <button
                  onClick={() =>
                    flushSave().catch(() => {})
                  }
                >
                  Retry save
                </button>
              )}

              <button
                aria-label="Dismiss error"
                onClick={() => setError('')}
              >
                <X size={18} />
              </button>
            </div>
          )}


          {!selected ? (

            <div className="welcome-screen">

              <div className="welcome-icon">
                <FileText size={50} />
              </div>

              <span className="eyebrow">
                YOUR TEAM WORKSPACE
              </span>

              <h2>Great ideas start here.</h2>

              <p>
                Create, edit and share documents in
                one simple workspace.
              </p>

              <div className="welcome-actions">

                <button
                  className="primary-button"
                  disabled={busy}
                  onClick={createDocument}
                >
                  <Plus size={18} />
                  Create document
                </button>

                <button
                  className="secondary-button"
                  disabled={busy}
                  onClick={() =>
                    fileInput.current.click()
                  }
                >
                  <Upload size={18} />
                  Import file
                </button>

              </div>

              <div className="feature-grid">

                <div className="feature-card">
                  <FileText size={24} />
                  <h3>Rich-text editing</h3>
                  <p>
                    Format your ideas with a
                    distraction-free editor.
                  </p>
                </div>

                <div className="feature-card">
                  <CloudUpload size={24} />
                  <h3>Automatic saving</h3>
                  <p>
                    Your documents are saved as
                    you work.
                  </p>
                </div>

                <div className="feature-card">
                  <Users size={24} />
                  <h3>Simple sharing</h3>
                  <p>
                    Collaborate with viewer and
                    editor permissions.
                  </p>
                </div>

              </div>

            </div>

          ) : (

            <>
              <div className="document-header">

                <div className="document-heading">

                  <input
                    className="title-input"
                    aria-label="Document title"
                    value={title}
                    disabled={!editable || busy}
                    maxLength={200}
                    onChange={(event) => {
                      const value = event.target.value

                      setTitle(value)

                      if (value.trim()) {
                        scheduleSave({
                          title: value.trim(),
                        })
                      }
                    }}
                    onBlur={() => {
                      if (!title.trim()) {
                        setTitle(selected.title)
                      }
                    }}
                  />

                  <div className="document-meta">

                    <span>
                      {selected.owner_name}
                      {' · '}
                      {selected.permission}
                    </span>

                    <span
                      className={
                        `save-status ${saveStatus}`
                      }
                      aria-live="polite"
                    >
                      {saveStatus === 'saved' ? (
                        <CheckCircle2 size={15} />
                      ) : (
                        <CloudUpload size={15} />
                      )}

                      {{
                        saved: 'All changes saved',
                        saving: 'Saving...',
                        unsaved: 'Unsaved changes',
                        error: 'Save failed',
                      }[saveStatus]}
                    </span>

                  </div>

                </div>


                <div className="document-actions">

                  {editable && (
                    <button
                      className="secondary-button"
                      disabled={busy}
                      onClick={() =>
                        flushSave().catch(() => {})
                      }
                    >
                      Save
                    </button>
                  )}

                  {selected.permission === 'owner' && (
                    <>
                      <button
                        className="primary-button"
                        disabled={busy}
                        onClick={openShareDialog}
                      >
                        <Share2 size={17} />
                        Share
                      </button>

                      <button
                        className="danger-button"
                        disabled={busy}
                        title="Delete document"
                        aria-label="Delete document"
                        onClick={handleDelete}
                      >
                        <Trash2 size={19} />
                      </button>
                    </>
                  )}

                </div>

              </div>

              <DocumentEditor
                key={`${userId}-${selected.id}`}
                content={selected.content}
                editable={editable && !busy}
                onChange={(content) =>
                  scheduleSave({ content })
                }
              />

            </>

          )}

        </main>

      </div>


      {showShare && selected && (

        <div className="modal-backdrop">

          <section
            className="share-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Share document"
          >

            <div className="modal-header">

              <div>
                <h2>Share document</h2>
                <p>{selected.title}</p>
              </div>

              <button
                className="icon-button"
                aria-label="Close sharing"
                onClick={() => setShowShare(false)}
              >
                <X size={21} />
              </button>

            </div>


            <form
              className="share-form"
              onSubmit={handleShare}
            >

              <label htmlFor="recipient">
                Add a team member
              </label>

              <select
                id="recipient"
                value={recipient}
                required
                onChange={(event) =>
                  setRecipient(event.target.value)
                }
              >

                <option value="">
                  Select a user
                </option>

                {users
                  .filter((user) => user.id !== userId)
                  .map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name} — {user.email}
                    </option>
                  ))}

              </select>

              <label htmlFor="permission">
                Access permission
              </label>

              <select
                id="permission"
                value={permission}
                onChange={(event) =>
                  setPermission(event.target.value)
                }
              >
                <option value="editor">
                  Editor — Can edit
                </option>

                <option value="viewer">
                  Viewer — Read only
                </option>
              </select>

              <button
                className="primary-button"
                disabled={busy || !recipient}
                type="submit"
              >
                <Share2 size={17} />
                Grant access
              </button>

            </form>


            <div className="people-section">

              <h3>People with access</h3>

              <div className="person-row">
                <div className="avatar">
                  {currentUser?.name?.[0]}
                </div>

                <div className="person-info">
                  <strong>{currentUser?.name}</strong>
                  <small>{currentUser?.email}</small>
                </div>

                <span className="role-tag">Owner</span>
              </div>

              {shares.map((share) => (

                <div
                  className="person-row"
                  key={share.user_id}
                >

                  <div className="avatar">
                    {share.name[0]}
                  </div>

                  <div className="person-info">
                    <strong>{share.name}</strong>
                    <small>{share.email}</small>
                  </div>

                  <span className="role-tag">
                    {share.permission}
                  </span>

                  <button
                    className="icon-button"
                    disabled={busy}
                    aria-label={
                      `Revoke access for ${share.name}`
                    }
                    title="Revoke access"
                    onClick={() =>
                      revokeAccess(share.user_id)
                    }
                  >
                    <X size={16} />
                  </button>

                </div>

              ))}

            </div>

            <div className="modal-footer">

              <button
                className="primary-button"
                onClick={() => setShowShare(false)}
              >
                Done
              </button>

            </div>

          </section>

        </div>

      )}

    </div>
  )
}
