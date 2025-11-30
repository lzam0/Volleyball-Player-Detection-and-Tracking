export function Button({ children, className = "", variant = "default", ...props }) {
  const base = "px-4 py-2 rounded-xl font-medium transition";

  const styles = {
    default: "bg-black text-white hover:bg-neutral-800",
    outline: "border border-neutral-300 hover:bg-neutral-100",
  };

  return (
    <button className={`${base} ${styles[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}
