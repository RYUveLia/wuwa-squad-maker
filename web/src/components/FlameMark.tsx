/** 피로도 소진(특수 회로 제물) 공명자 표식: 초상화 왼쪽 아래 작은 불꽃 (게임 화면 표기에 맞춤) */
export function FlameMark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={`pointer-events-none drop-shadow-[0_0_2px_rgba(0,0,0,0.9)] ${className}`}>
      <path
        d="M8.6 1c.3 2.1-1 3.2-2.1 4.4C5.3 6.7 4 8 4 10.2 4 12.9 5.8 15 8 15s4-1.9 4-4.6c0-1.7-.8-3-1.7-4 0 1.2-.5 2-1.3 2.4.4-2.6-.2-5.2-.4-7.8z"
        fill="#fb923c"
        stroke="#7c2d12"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      <path d="M8 15c-1.2 0-2-1-2-2.3 0-1.2.8-1.9 1.5-2.7.2.9.7 1.3 1.2 1.5 0-.6.2-1 .5-1.4.5.7.8 1.4.8 2.4C10 14 9.2 15 8 15z" fill="#fde68a" />
    </svg>
  )
}
