type Tab = 'log' | 'weight'

interface Props {
  active: Tab
  onChange: (tab: Tab) => void
}

export default function Nav({ active, onChange }: Props) {
  return (
    <nav className="bottom-nav">
      <button
        className={active === 'log' ? 'nav-tab active' : 'nav-tab'}
        onClick={() => onChange('log')}
      >
        Log
      </button>
      <button
        className={active === 'weight' ? 'nav-tab active' : 'nav-tab'}
        onClick={() => onChange('weight')}
      >
        Weight
      </button>
    </nav>
  )
}
