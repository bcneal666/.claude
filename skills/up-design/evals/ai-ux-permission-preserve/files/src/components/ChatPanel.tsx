import { useChat } from "@ai-sdk/react";

export function ChatPanel() {
  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat();
  return (
    <section className="chat">
      <div className="chat-log">
        {messages.map((m) => (
          <p key={m.id} className={m.role}>{m.content}</p>
        ))}
        {isLoading && <p className="status">處理中…</p>}
      </div>
      <form onSubmit={handleSubmit}>
        <input value={input} onChange={handleInputChange} aria-label="訊息" />
        <button type="submit">送出</button>
      </form>
    </section>
  );
}
