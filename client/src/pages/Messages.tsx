export default function Messages() {
  return (
    <div className="split">
      <div className="inbox">
        <div className="inboxHeader">Messages</div>
        <div className="muted tiny" style={{ padding: 12 }}>
          Connect a backend to list chats.
        </div>
      </div>
      <div className="empty">Select a chat to start messaging.</div>
    </div>
  );
}
