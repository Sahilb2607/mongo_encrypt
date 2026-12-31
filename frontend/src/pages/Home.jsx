import { useMemo, useState } from 'react'
import { AgGridReact } from 'ag-grid-react'
import { AllCommunityModule, ModuleRegistry, themeQuartz } from 'ag-grid-community'
import { ArrowDown, ArrowUpRight, Fingerprint, LockKeyhole, LogOut, RotateCcw, Search, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getApiErrorMessage } from '../utils/apiClient'
import { createVaultRecord, logoutUser } from '../utils/auth'
import { searchUsers as searchUserRecords } from '../utils/searchUsers'

ModuleRegistry.registerModules([AllCommunityModule])

const GRID_FIELDS = ['name', 'email', 'phone', 'city']
const homeGridTheme = themeQuartz.withParams({
  backgroundColor: '#101013',
  borderColor: '#28282d',
  browserColorScheme: 'dark',
  foregroundColor: '#f3f2f6',
  headerBackgroundColor: '#18181c',
})

function Home({ onLogout }) {
  const [signup, setSignup] = useState({ name: '', email: '', phone: '', city: '' })
  const [gridApi, setGridApi] = useState(null)
  const [totalRecords, setTotalRecords] = useState(0)
  const [isRegistering, setIsRegistering] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [gridError, setGridError] = useState('')

  const dataSource = useMemo(() => ({
    getRows: async (params) => {
      setGridError('')

      try {
        const result = await searchUserRecords({
          startRow: params.startRow,
          endRow: params.endRow,
          sortModel: params.sortModel,
          filterModel: params.filterModel,
        })

        setTotalRecords(result.total)
        params.successCallback(result.users, result.total)
      } catch (error) {
        setGridError(getApiErrorMessage(error))
        params.failCallback()
      }
    },
  }), [])

  const columnDefs = useMemo(
    () => GRID_FIELDS.map((field) => ({
      field,
      headerName: field.toUpperCase(),
      sortable: true,
      filter: 'agTextColumnFilter',
      floatingFilter: true,
      filterParams: {
        filterOptions: field === 'name' || field === 'city' ? ['startsWith'] : ['equals'],
        maxNumConditions: 1,
        debounceMs: 300,
        buttons: ['reset', 'apply'],
        closeOnApply: true,
      },
    })),
    [],
  )

  const defaultColDef = useMemo(
    () => ({
      sortable: true,
      filter: true,
      resizable: true,
      minWidth: 180,
      flex: 1,
    }),
    [],
  )

  function updateSignup(event) {
    setSignup({ ...signup, [event.target.name]: event.target.value })
  }

  async function handleRegister(event) {
    event.preventDefault()
    setFeedback(null)
    setIsRegistering(true)

    try {
      const body = await createVaultRecord(signup)
      setFeedback({ type: 'success', text: body.message || 'Your details were encrypted and saved.' })
      setSignup({ name: '', email: '', phone: '', city: '' })
      gridApi?.refreshInfiniteCache()
    } catch (error) {
      setFeedback({ type: 'error', text: getApiErrorMessage(error) })
    } finally {
      setIsRegistering(false)
    }
  }

  async function handleLogout() {
    setFeedback(null)

    try {
      await logoutUser()
      onLogout()
    } catch (error) {
      setFeedback({ type: 'error', text: getApiErrorMessage(error) })
    }
  }

  function onGridReady(params) {
    setGridApi(params.api)
    params.api.setGridOption('datasource', dataSource)
  }

  function clearGridFilters() {
    if (!gridApi) return

    gridApi.setFilterModel(null)
    gridApi.applyColumnState({ defaultState: { sort: null } })
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Vault home">
          <span className="brand-mark"><Fingerprint size={19} strokeWidth={1.8} /></span>
          <span>cipher<span className="brand-light">vault</span></span>
        </a>
        <div className="topbar-actions">
          <div className="topbar-status"><span className="status-dot" /> AES-256 encrypted</div>
          <Link className="logout-button" to="/demo">Sample database</Link>
          <button className="logout-button" type="button" onClick={handleLogout}>
            <LogOut size={14} /> Log out
          </button>
        </div>
      </header>

      <section className="hero-section">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> PRIVATE DATA, BY DESIGN</div>
          <h1>Your data.<br /><span>Your control.</span></h1>
          <p>Register encrypted records and find them when you need them. Your information stays protected at rest.</p>
          <a className="scroll-cue" href="#workspace">Explore the vault <ArrowDown size={15} /></a>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="orbit orbit-three" />
          <div className="vault-core"><LockKeyhole size={36} strokeWidth={1.35} /></div>
          <span className="art-label label-top">AES / GCM</span>
          <span className="art-label label-bottom">PRIVATE BY DEFAULT</span>
          <span className="art-node node-one" />
          <span className="art-node node-two" />
        </div>
      </section>

      <section className="workspace-section" id="workspace">
        <div className="section-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> YOUR SECURE WORKSPACE</div>
            <h2>What would you like to do?</h2>
          </div>
          <div className="section-note"><ShieldCheck size={16} /> Fields are encrypted before storage</div>
        </div>

        <div className="action-grid">
          <form className="action-card register-card" onSubmit={handleRegister}>
            <div className="card-heading">
              <span className="card-icon"><LockKeyhole size={18} /></span>
              <div><h3>Register a record</h3><p>Add a new encrypted entry to your vault.</p></div>
              <span className="step-number">01</span>
            </div>
            <div className="form-grid">
              <label className="field-label">Full name
                <input name="name" value={signup.name} onChange={updateSignup} placeholder="e.g. Alex Morgan" autoComplete="name" required />
              </label>
              <label className="field-label">Email address
                <input name="email" type="email" value={signup.email} onChange={updateSignup} placeholder="alex@example.com" autoComplete="email" required />
              </label>
              <label className="field-label">Phone number
                <input name="phone" type="tel" value={signup.phone} onChange={updateSignup} placeholder="+1 (555) 000-0000" autoComplete="tel" required />
              </label>
              <label className="field-label">City
                <input name="city" value={signup.city} onChange={updateSignup} placeholder="e.g. Portland" autoComplete="address-level2" required />
              </label>
            </div>
            <button className="primary-button register-button" type="submit" disabled={isRegistering}>
              {isRegistering ? 'Encrypting & saving…' : 'Register securely'} <ArrowUpRight size={17} />
            </button>
            <div className="search-hint register-hint"><LockKeyhole size={12} /> Encrypted before saving</div>
          </form>

          <section className="action-card search-card" aria-label="Grid filtering help">
            <div className="card-heading">
              <span className="card-icon search-icon"><Search size={18} /></span>
              <div><h3>Filter shared records</h3><p>Filters are applied securely by the backend.</p></div>
              <span className="step-number">02</span>
            </div>
            <p className="text-sm leading-6 text-[#929099]">
              Use the filters below the column headings. Multiple filters are combined with AND.
              Name and city use prefix matching; email and phone use exact matching.
            </p>
          </section>
        </div>

        {feedback && (
          <div className={`feedback-message ${feedback.type}`} role="status">
            {feedback.type === 'success' ? <ShieldCheck size={17} /> : <span className="feedback-mark">!</span>}
            {feedback.text}
          </div>
        )}
      </section>

      <section className="results-anchor" aria-label="Shared records">
        <div className="section-heading">
          <div>
            <div className="eyebrow"><span className="eyebrow-line" /> SHARED DATABASE</div>
            <h2>All records</h2>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="section-note"><ShieldCheck size={16} /> {totalRecords} matching records</div>
            <button
              className="inline-flex items-center gap-2 rounded-lg border border-[#303036] px-4 py-2 text-sm font-medium text-[#c8c6ce] transition hover:bg-[#18181c]"
              type="button"
              onClick={clearGridFilters}
            >
              <RotateCcw size={15} /> Clear filters and sorting
            </button>
          </div>
        </div>
        <div className="mb-4 text-sm text-[#898991]">
          All authenticated users can view these records. Sort columns by clicking their headings; hold Ctrl to sort by multiple columns.
        </div>
        {gridError && (
          <div className="feedback-message error" role="alert">{gridError}</div>
        )}
        <div className="h-[560px] w-full overflow-hidden rounded-xl border border-[#28282d]">
          <AgGridReact
            theme={homeGridTheme}
            columnDefs={columnDefs}
            defaultColDef={defaultColDef}
            getRowId={(params) => params.data._id}
            onGridReady={onGridReady}
            rowModelType="infinite"
            cacheBlockSize={10}
            maxConcurrentDatasourceRequests={1}
            pagination={true}
            paginationPageSize={10}
            paginationPageSizeSelector={[10, 20, 30]}
            multiSortKey="ctrl"
            rowHeight={58}
            headerHeight={48}
          />
        </div>
        <p className="mt-4 text-xs text-[#77747e]">
          Values are decrypted for display only after the backend matches the encrypted lookup hashes.
        </p>
      </section>

      <footer className="page-footer">
        <span>cipher<span className="brand-light">vault</span></span>
        <span>Built for privacy. Secured at rest.</span>
      </footer>
    </main>
  )
}

export default Home
