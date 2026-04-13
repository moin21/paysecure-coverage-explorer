export default function Header({ onInquiryClick }) {
  return (
    <header className="flex items-center justify-between px-6 py-3 border-b border-border">
      <div className="flex items-center gap-4">
        <img
          src="/Paysecure-logo.svg"
          alt="Paysecure"
          className="h-7"
        />
        <span className="text-sm text-text-muted hidden sm:inline border-l border-border pl-4">
          Coverage Explorer
        </span>
      </div>
      <button
        onClick={onInquiryClick}
        className="px-4 py-2 bg-brand-purple/10 text-brand-purple-light rounded-lg hover:bg-brand-purple hover:text-white transition-colors text-sm font-medium"
      >
        Start Inquiry
      </button>
    </header>
  );
}
