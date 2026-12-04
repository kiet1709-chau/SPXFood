import { Link } from "react-router";

export default function Brand({ className = "", logoClassName = "h-9 w-9", textClassName = "text-xl" }) {
  return (
    <Link to="/" className={`inline-flex items-center gap-2 ${className}`}>
      <img src="/logo.svg" alt="" className={`${logoClassName} object-contain`} />
      <span className={`${textClassName} font-bold tracking-tight text-primary`}>
        SPXFood
      </span>
    </Link>
  );
}
