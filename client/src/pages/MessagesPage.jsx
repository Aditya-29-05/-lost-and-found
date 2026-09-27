import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { MessageSquare, Inbox, MapPin, Send, ArrowLeft } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const formatTime = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
};

const MessagesPage = () => {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, decrementUnreadCount, fetchUnreadCount } = useSocket();

  const [conversations, setConversations] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [partnerTyping, setPartnerTyping] = useState(false);

  const messagesEndRef = useRef(null);
  const messagesBodyRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Reliable scroll to bottom of chat
  const scrollToBottom = (behavior = 'smooth') => {
    if (messagesBodyRef.current) {
      messagesBodyRef.current.scrollTo({
        top: messagesBodyRef.current.scrollHeight,
        behavior
      });
    } else if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior, block: 'end' });
    }
  };

  // Fetch user conversations list
  const loadConversations = useCallback(async () => {
    try {
      const res = await api.get('/chat/conversations');
      setConversations(res.data.data || []);
    } catch (err) {
      console.error('Failed to load conversations:', err);
    } finally {
      setLoadingConversations(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Load active conversation & message history
  const loadActiveConversation = useCallback(
    async (convId) => {
      if (!convId) {
        setActiveConv(null);
        setMessages([]);
        return;
      }
      setLoadingMessages(true);
      try {
        const res = await api.get(`/chat/conversations/${convId}/messages`);
        setActiveConv(res.data.data.conversation);
        setMessages(res.data.data.messages || []);

        // Decrement unread count locally and refresh
        setConversations((prev) =>
          prev.map((c) => (c._id === convId ? { ...c, unreadCount: 0 } : c))
        );
        decrementUnreadCount(1);
        fetchUnreadCount();

        setTimeout(() => scrollToBottom('auto'), 50);
      } catch (err) {
        console.error('Failed to load conversation messages:', err);
      } finally {
        setLoadingMessages(false);
      }
    },
    [decrementUnreadCount, fetchUnreadCount]
  );

  useEffect(() => {
    if (conversationId) {
      loadActiveConversation(conversationId);
    } else {
      setActiveConv(null);
      setMessages([]);
    }
  }, [conversationId, loadActiveConversation]);

  // Socket room joining and listeners
  useEffect(() => {
    if (!socket) return;

    const joinCurrentRoom = () => {
      if (conversationId) {
        socket.emit('join_conversation', conversationId);
      }
    };

    joinCurrentRoom();
    socket.on('connect', joinCurrentRoom);
    socket.on('reconnect', joinCurrentRoom);

    const handleReceiveMessage = (data) => {
      if (data.conversationId === conversationId) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === data.message._id)) return prev;
          return [...prev, data.message];
        });
        setPartnerTyping(false);
        setTimeout(() => scrollToBottom('smooth'), 50);
      }

      // Reorder sidebar list with newest message at top
      setConversations((prev) => {
        const targetConv = prev.find((c) => c._id === data.conversationId);
        const otherConvs = prev.filter((c) => c._id !== data.conversationId);
        if (targetConv) {
          const updatedConv = {
            ...targetConv,
            lastMessage: {
              text: data.message.text,
              sender: data.message.sender,
              createdAt: data.message.createdAt
            },
            unreadCount: data.conversationId === conversationId ? 0 : (targetConv.unreadCount || 0) + 1
          };
          return [updatedConv, ...otherConvs];
        }
        return prev;
      });
    };

    const handleNewMessageNotification = (data) => {
      // Update sidebar if message arrived for another conversation
      setConversations((prev) => {
        const targetConv = prev.find((c) => c._id === data.conversationId);
        const otherConvs = prev.filter((c) => c._id !== data.conversationId);
        if (targetConv) {
          const updatedConv = {
            ...targetConv,
            lastMessage: {
              text: data.message.text,
              sender: data.message.sender,
              createdAt: data.message.createdAt
            },
            unreadCount: data.conversationId === conversationId ? 0 : (targetConv.unreadCount || 0) + 1
          };
          return [updatedConv, ...otherConvs];
        }
        return prev;
      });
    };

    const handleUserTyping = (data) => {
      if (data.conversationId === conversationId) {
        setPartnerTyping(true);
        setTimeout(() => scrollToBottom('smooth'), 50);
      }
    };

    const handleUserStopTyping = (data) => {
      if (data.conversationId === conversationId) {
        setPartnerTyping(false);
      }
    };

    socket.on('receive_message', handleReceiveMessage);
    socket.on('new_message_notification', handleNewMessageNotification);
    socket.on('user_typing', handleUserTyping);
    socket.on('user_stop_typing', handleUserStopTyping);

    return () => {
      if (conversationId) {
        socket.emit('leave_conversation', conversationId);
      }
      socket.off('connect', joinCurrentRoom);
      socket.off('reconnect', joinCurrentRoom);
      socket.off('receive_message', handleReceiveMessage);
      socket.off('new_message_notification', handleNewMessageNotification);
      socket.off('user_typing', handleUserTyping);
      socket.off('user_stop_typing', handleUserStopTyping);
    };
  }, [socket, conversationId]);

  // Auto-scroll whenever messages list or typing state changes
  useEffect(() => {
    scrollToBottom('smooth');
  }, [messages.length, partnerTyping]);

  // Handle typing indicator emission
  const handleInputChange = (e) => {
    setInputText(e.target.value);

    if (!socket || !conversationId) return;

    socket.emit('typing', {
      conversationId,
      userName: user?.name || 'User'
    });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop_typing', { conversationId });
    }, 1500);
  };

  // Send message handler
  const handleSendMessage = async (e) => {
    e?.preventDefault();
    const textToSend = inputText.trim();
    if (!textToSend || sending || !conversationId) return;

    setSending(true);
    setInputText('');

    if (socket) {
      socket.emit('stop_typing', { conversationId });
    }

    try {
      if (socket && socket.connected) {
        // Socket.io dispatch
        socket.emit('send_message', {
          conversationId,
          senderId: user._id,
          text: textToSend
        });
      } else {
        // Fallback REST API
        const res = await api.post(`/chat/conversations/${conversationId}/messages`, {
          text: textToSend
        });
        if (res.data?.data) {
          setMessages((prev) => {
            if (prev.some((m) => m._id === res.data.data._id)) return prev;
            return [...prev, res.data.data];
          });
        }
      }
      setTimeout(() => scrollToBottom('smooth'), 50);
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setSending(false);
    }
  };

  // Helper to get partner from participants
  const getPartner = (participants) => {
    if (!participants || !Array.isArray(participants)) return { name: 'User' };
    return (
      participants.find((p) => (p._id || p) !== user?._id) || {
        name: 'User'
      }
    );
  };

  const partner = activeConv ? getPartner(activeConv.participants) : null;

  return (
    <div className="messages-page-wrapper">
      <div className="messages-container">
        {/* Left Sidebar: Conversations list */}
        <aside
          className={`conversations-sidebar ${
            conversationId ? 'sidebar-hidden-mobile' : ''
          }`}
        >
          <div className="conversations-header">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MessageSquare size={18} />
              <span>Messages</span>
            </h2>
          </div>

          <div className="conversations-list">
            {loadingConversations ? (
              <div className="chat-loading-state">
                <p>Loading conversations…</p>
              </div>
            ) : conversations.length === 0 ? (
              <div className="chat-empty-state">
                <Inbox size={32} className="text-muted" style={{ margin: '0 auto 0.5rem' }} />
                <p>No messages yet</p>
                <small>
                  When you message an item finder or owner, your chats will appear here.
                </small>
                <Link to="/items" className="btn-outline btn-sm" style={{ marginTop: '0.75rem' }}>
                  Browse Items
                </Link>
              </div>
            ) : (
              conversations.map((conv) => {
                const otherUser = getPartner(conv.participants);
                const isActive = conv._id === conversationId;
                const itemThumb = conv.item?.images?.[0];

                return (
                  <div
                    key={conv._id}
                    className={`conversation-item ${isActive ? 'active' : ''} ${
                      conv.unreadCount > 0 ? 'unread' : ''
                    }`}
                    onClick={() => navigate(`/messages/${conv._id}`)}
                  >
                    <div className="conv-avatar-wrapper">
                      {otherUser?.profileImage ? (
                        <img
                          src={otherUser.profileImage}
                          alt={otherUser.name}
                          className="conv-avatar"
                        />
                      ) : (
                        <div className="conv-avatar-placeholder">
                          {otherUser?.name?.[0]?.toUpperCase() || 'U'}
                        </div>
                      )}
                      {itemThumb && (
                        <img
                          src={itemThumb}
                          alt="Item"
                          className="conv-item-badge-img"
                        />
                      )}
                    </div>

                    <div className="conv-info">
                      <div className="conv-info-top">
                        <span className="conv-partner-name">{otherUser.name}</span>
                        <span className="conv-time">
                          {formatTime(conv.lastMessage?.createdAt || conv.updatedAt)}
                        </span>
                      </div>

                      <div className="conv-item-title">
                        <span
                          className={`conv-type-tag ${
                            conv.item?.type === 'LOST' ? 'tag-lost' : 'tag-found'
                          }`}
                        >
                          {conv.item?.type}
                        </span>{' '}
                        {conv.item?.title || 'Item'}
                      </div>

                      <div className="conv-last-msg-row">
                        <p className="conv-last-message">
                          {conv.lastMessage?.text || 'Started conversation'}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="conv-unread-badge">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Pane: Active Chat Area */}
        <main
          className={`chat-main-area ${
            !conversationId ? 'chat-hidden-mobile' : ''
          }`}
        >
          {conversationId && activeConv ? (
            <div className="chat-thread-container">
              {/* Chat Top Header: Partner & Item Context */}
              <div className="chat-thread-header">
                <button
                  className="chat-back-btn-mobile"
                  onClick={() => navigate('/messages')}
                  aria-label="Back to conversations"
                >
                  ←
                </button>

                <div className="chat-header-partner">
                  {partner?.profileImage ? (
                    <img
                      src={partner.profileImage}
                      alt={partner.name}
                      className="chat-header-avatar"
                    />
                  ) : (
                    <div className="chat-header-avatar-placeholder">
                      {partner?.name?.[0]?.toUpperCase() || 'U'}
                    </div>
                  )}
                  <div>
                    <h3>{partner?.name}</h3>
                    <span className="chat-online-status">Active now</span>
                  </div>
                </div>

                {activeConv.item && (
                  <div className="chat-header-item-card">
                    {activeConv.item.images?.[0] && (
                      <img
                        src={activeConv.item.images[0]}
                        alt={activeConv.item.title}
                        className="chat-item-card-img"
                      />
                    )}
                    <div className="chat-item-card-details">
                      <span className="chat-item-title-link">
                        <span
                          className={`chat-item-type-badge ${
                            activeConv.item.type === 'LOST'
                              ? 'type-lost'
                              : 'type-found'
                          }`}
                        >
                          {activeConv.item.type}
                        </span>{' '}
                        {activeConv.item.title}
                      </span>
                      <span className="chat-item-loc">
                        <MapPin size={12} className="meta-icon" style={{ display: 'inline', verticalAlign: 'middle', marginRight: '0.25rem' }} />
                        {activeConv.item.location}
                      </span>
                    </div>
                    <Link
                      to={`/items/${activeConv.item._id}`}
                      className="btn-outline btn-xs"
                      target="_blank"
                    >
                      View Item
                    </Link>
                  </div>
                )}
              </div>

              {/* Messages History */}
              <div className="chat-messages-body" ref={messagesBodyRef}>
                {loadingMessages ? (
                  <div className="chat-loading-state">
                    <p>Loading messages…</p>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="chat-intro-banner">
                    <p>
                      Start the conversation with <strong>{partner?.name}</strong> regarding{' '}
                      <strong>{activeConv.item?.title}</strong>.
                    </p>
                    <small>Keep communications respectful and coordinate item returns safely.</small>
                  </div>
                ) : (
                  messages.map((msg, index) => {
                    const isMe =
                      (msg.sender?._id || msg.sender) === user?._id;
                    const showTime =
                      index === messages.length - 1 ||
                      new Date(messages[index + 1]?.createdAt) -
                        new Date(msg.createdAt) >
                        5 * 60 * 1000;

                    return (
                      <div
                        key={msg._id || index}
                        className={`message-bubble-row ${
                          isMe ? 'message-sent' : 'message-received'
                        }`}
                      >
                        <div className="message-bubble-content">
                          <p className="message-text">{msg.text}</p>
                          {showTime && (
                            <span className="message-time">
                              {formatTime(msg.createdAt)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}

                {/* Typing indicator */}
                {partnerTyping && (
                  <div className="message-bubble-row message-received">
                    <div className="typing-indicator-bubble">
                      <span className="typing-dot" />
                      <span className="typing-dot" />
                      <span className="typing-dot" />
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Message Input Box */}
              <form onSubmit={handleSendMessage} className="chat-input-bar">
                <input
                  type="text"
                  value={inputText}
                  onChange={handleInputChange}
                  placeholder={`Message ${partner?.name || ''}…`}
                  className="chat-text-input"
                  disabled={sending}
                  autoFocus
                />
                <button
                  type="submit"
                  className="btn-primary chat-send-btn"
                  disabled={!inputText.trim() || sending}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                >
                  {sending ? '…' : (
                    <>
                      <span>Send</span>
                      <Send size={14} />
                    </>
                  )}
                </button>
              </form>
            </div>
          ) : (
            <div className="no-chat-selected">
              <div className="no-chat-placeholder">
                <MessageSquare size={40} className="text-muted" style={{ margin: '0 auto 0.75rem' }} />
                <h3>Select a Conversation</h3>
                <p>
                  Choose a chat from the left or message an item finder/owner
                  to start chatting.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default MessagesPage;
