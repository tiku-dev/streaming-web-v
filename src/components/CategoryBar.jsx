export function CategoryBar({
  categories,
  selectedCategory,
  onSelectCategory,
}) {
  if (!categories.length) {
    return null
  }

  return (
    <div
      role="region"
      aria-label="Channel categories"
      className="flex flex-wrap items-center gap-2"
    >
      <button
        type="button"
        onClick={() => onSelectCategory('')}
        aria-pressed={selectedCategory === ''}
        className={`min-h-8 rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors ${
          selectedCategory === ''
            ? 'border-accent bg-accent text-white'
            : 'border-border bg-surface text-text-secondary hover:border-text-secondary/40 hover:text-text-primary'
        }`}
      >
        All Channels
      </button>

      {categories.map((cat) => {
        const isActive = selectedCategory === cat.slug
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(cat.slug)}
            aria-pressed={isActive}
            className={`min-h-8 rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors ${
              isActive
                ? 'border-accent bg-accent text-white'
                : 'border-border bg-surface text-text-secondary hover:border-text-secondary/40 hover:text-text-primary'
            }`}
          >
            {cat.name}{' '}
            <span className="opacity-75">({cat.online_channel_count})</span>
          </button>
        )
      })}
    </div>
  )
}
