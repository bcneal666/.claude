export function Signup() {
  return (
    <form>
      <h1>Join Acme Cloud</h1>
      <label htmlFor="email">Email</label>
      <input id="email" type="email" name="email" autoComplete="email" />
      <label htmlFor="code">Invite code</label>
      <input
        id="code"
        name="code"
        onPaste={(e) => e.preventDefault()}
      />
      <button
        onClick={() => {
          (document.getElementById("code") as HTMLInputElement).value = "";
        }}
      >
        Clear code
      </button>
      <input type="checkbox" id="terms" />
      <label>I agree to the terms</label>
      <button type="submit">Create account</button>
    </form>
  );
}
