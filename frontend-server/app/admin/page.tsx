import { redirect } from "next/navigation";
import { isAdmin } from "../../lib/auth";

export default async function AdminLogin({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await isAdmin()) redirect("/admin/dashboard");
  const params = await searchParams;
  const rejected = params.error === "1";

  return (
    <div className="portal">
      <section className="login">
        <p className="eyebrow">KRIYOMA</p>
        <h1>Admin</h1>
        <p>Sign in to open the admin dashboard.</p>
        <form action="/admin/login" method="post">
          <label>
            Login
            <input name="login" autoComplete="username" required />
          </label>
          <label>
            Password
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          {rejected ? <p className="login-error">Login or password was not accepted.</p> : null}
          <button type="submit">Sign in</button>
        </form>
        <p className="login-hint">Local sign-in is admin / kriyoma.</p>
      </section>
    </div>
  );
}
