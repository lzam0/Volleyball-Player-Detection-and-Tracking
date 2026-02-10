export function Card({ className = "", children }) {
  return (
    <div className={`bg-white border border-neutral-200 rounded-2xl ${className}`}>
      {children}
    </div>
  );
}

export function CardContent({ className = "", children }) {
  return (
    <div className={`p-4 ${className}`}>
      {children}
    </div>
  );
}
