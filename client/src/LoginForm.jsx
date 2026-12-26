// The login and create-account form.
import { useState } from 'react';

export default function LoginForm({ onSubmit }) {
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const mode = event.nativeEvent.submitter?.value ?? 'login'; // which button was clicked
    setError('');
    try {
      await onSubmit(mode, { email: form.get('email'), password: form.get('password') });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <h1>Log in to the warehouse</h1>
      <p>See the stock on every rack and send medicine to pharmacies.</p>
      <label>Email<input name="email" type="email" autoComplete="email" /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" /></label>
      {error && <p role="alert">{error}</p>}
      <button value="login">Log in</button>
      <button className="second" value="register">Create account</button>
    </form>
  );
}
