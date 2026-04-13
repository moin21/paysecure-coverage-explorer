export default function InquiryBasket({ count, onClick }) {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-6 right-6 z-30 flex items-center gap-2 px-5 py-3 bg-brand-purple text-white rounded-full shadow-lg hover:bg-brand-purple-light transition-all hover:scale-105"
    >
      {count > 0 ? (
        <>
          <span className="bg-white text-brand-purple text-sm font-bold w-6 h-6 rounded-full flex items-center justify-center">
            {count}
          </span>
          <span className="font-medium">
            method{count !== 1 ? 's' : ''} selected — Start Inquiry
          </span>
        </>
      ) : (
        <span className="font-medium">Start Inquiry</span>
      )}
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
      </svg>
    </button>
  );
}
