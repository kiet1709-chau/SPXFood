import { Link } from "react-router";

const UnauthorizedPage = () => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-bold text-destructive">
        403 - Không có quyền truy cập
      </h1>

      <p className="text-muted-foreground">
        Bạn không có quyền truy cập vào trang này.
      </p>

      <Link
        to="/"
        className="inline-flex h-9 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
      >
        Quay về trang chủ
      </Link>
    </div>
  );
};

export default UnauthorizedPage;
