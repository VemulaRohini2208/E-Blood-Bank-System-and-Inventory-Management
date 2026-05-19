import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import API from '../../utils/api';
import { getSocket } from '../../utils/socket';
import toast from 'react-hot-toast';
import { FiSend, FiUser, FiSearch, FiClock, FiMessageSquare, FiArrowLeft, FiPlus, FiX } from 'react-icons/fi';

const Messages = () => {
  const { user } = useSelector((state) => state.auth);
  const location = useLocation();
  const [conversations, setConversations] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [convLoading, setConvLoading] = useState(true);
  
  // New conversation state
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const messagesEndRef = useRef(null);
  const socket = getSocket();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (location.state?.targetUser) {
      setSelectedUser(location.state.targetUser);
    }
  }, [location.state]);

  const loadConversations = useCallback(async () => {
    try {
      const { data } = await API.get('/messages/conversations');
      setConversations(data.data || []);
    } catch (err) {
      toast.error('Failed to load conversations');
    } finally {
      setConvLoading(false);
    }
  }, []);

  const handleSearch = useCallback(async (q) => {
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const { data } = await API.get(`/messages/search-users?query=${q}`);
      setSearchResults(data.data || []);
    } catch (err) {
      console.error('Search failed');
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (searchQuery) handleSearch(searchQuery);
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, handleSearch]);

  const startNewConversation = (targetUser) => {
    setSelectedUser(targetUser);
    setShowSearch(false);
    setSearchQuery('');
    setSearchResults([]);
    
    // Check if this user is already in our conversations list
    const existingConv = conversations.find(c => c.user._id === targetUser._id);
    if (!existingConv) {
      // Add a placeholder conversation so it shows in the sidebar immediately
      setConversations(prev => [
        {
          user: targetUser,
          lastMessage: { content: 'No messages yet', createdAt: new Date() },
          unreadCount: 0
        },
        ...prev
      ]);
    }
  };

  const loadConversation = useCallback(async (targetUserId) => {
    setLoading(true);
    try {
      const { data } = await API.get(`/messages/${targetUserId}`);
      setMessages(data.data || []);
      // Reset unread count for this user in the conversations list
      setConversations(prev => prev.map(c => 
        c.user._id === targetUserId ? { ...c, unreadCount: 0 } : c
      ));
    } catch (err) {
      toast.error('Failed to load messages');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (selectedUser) {
      loadConversation(selectedUser._id);
    }
  }, [selectedUser, loadConversation]);

  useEffect(() => {
    if (!socket) return;

    const handleMessage = (message) => {
      // If the message is from or to the currently selected user, add it to the list
      if (selectedUser && (message.sender._id === selectedUser._id || message.receiver._id === selectedUser._id)) {
        setMessages((prev) => [...prev, message]);
      } else {
        // Otherwise, update the conversations list (unread count and last message)
        loadConversations();
      }
    };

    socket.on('receive_message', handleMessage);
    socket.on('message_sent', handleMessage);

    return () => {
      socket.off('receive_message', handleMessage);
      socket.off('message_sent', handleMessage);
    };
  }, [socket, selectedUser, loadConversations]);

  const formatTime = (date) => {
    const d = new Date(date);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    
    if (isToday) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else {
      return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedUser || !socket) return;

    const messageData = {
      receiverId: selectedUser._id,
      content: newMessage.trim(),
    };

    socket.emit('send_message', messageData);
    setNewMessage('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 h-[calc(100vh-120px)] flex flex-col">
      <div className="flex-1 flex bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        
        {/* Sidebar: Conversations List */}
        <div className={`w-full md:w-80 border-r border-gray-100 flex flex-col ${selectedUser ? 'hidden md:flex' : 'flex'}`}>
          <div className="p-4 border-b border-gray-50 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <FiMessageSquare className="text-red-600" />
              Messages
            </h2>
            <button
              onClick={() => setShowSearch(!showSearch)}
              className={`p-1.5 rounded-full transition-colors ${
                showSearch ? 'bg-red-600 text-white' : 'bg-red-50 text-red-600 hover:bg-red-100'
              }`}
              title="New Conversation"
            >
              {showSearch ? <FiX size={18} /> : <FiPlus size={18} />}
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto relative">
            {showSearch && (
              <div className="absolute inset-0 bg-white z-10 flex flex-col">
                <div className="p-3 border-b border-gray-100">
                  <div className="relative">
                    <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                    <input
                      autoFocus
                      type="text"
                      placeholder="Search name or email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto">
                  {searching ? (
                    <div className="p-4 text-center text-xs text-gray-400">Searching...</div>
                  ) : searchQuery.length < 2 ? (
                    <div className="p-4 text-center text-xs text-gray-400">Type at least 2 characters to search</div>
                  ) : searchResults.length === 0 ? (
                    <div className="p-4 text-center text-xs text-gray-400">No users found</div>
                  ) : (
                    searchResults.map((u) => (
                      <div
                        key={u._id}
                        onClick={() => startNewConversation(u)}
                        className="p-3 flex items-center gap-3 hover:bg-gray-50 cursor-pointer border-b border-gray-50 last:border-0"
                      >
                        <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                          {u.profilePicture ? (
                            <img src={u.profilePicture} alt="" className="w-full h-full rounded-full object-cover" />
                          ) : (
                            <FiUser size={14} className="text-red-600" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">{u.name}</p>
                          <p className="text-[10px] text-gray-500 capitalize">{u.role.toLowerCase().replace('_', ' ')}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
            
            {convLoading ? (
              <div className="p-8 text-center"><div className="w-6 h-6 border-2 border-red-600 border-t-transparent rounded-full animate-spin mx-auto" /></div>
            ) : conversations.length === 0 ? (
              <div className="p-8 text-center text-gray-400">
                <p className="text-sm">No conversations yet</p>
              </div>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.user._id}
                  onClick={() => setSelectedUser(conv.user)}
                  className={`p-4 flex items-center gap-3 cursor-pointer hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0 ${
                    selectedUser?._id === conv.user._id ? 'bg-red-50' : ''
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0 relative">
                    {conv.user.profilePicture ? (
                      <img src={conv.user.profilePicture} alt="" className="w-full h-full rounded-full object-cover" />
                    ) : (
                      <FiUser className="text-red-600" />
                    )}
                    {conv.unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center">
                      <p className="text-sm font-semibold text-gray-900 truncate">{conv.user.name}</p>
                      <span className="text-[10px] text-gray-400">
                        {formatTime(conv.lastMessage.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 truncate mt-0.5">{conv.lastMessage.content}</p>
                    <p className="text-[10px] text-red-500 font-medium capitalize mt-0.5">
                      {conv.user.role.replace(/_/g, ' ').toLowerCase()}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className={`flex-1 flex flex-col ${!selectedUser ? 'hidden md:flex' : 'flex'}`}>
          {selectedUser ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-gray-50 flex items-center gap-3">
                <button 
                  onClick={() => setSelectedUser(null)}
                  className="md:hidden p-1 text-gray-500 hover:bg-gray-100 rounded-lg"
                >
                  <FiArrowLeft size={20} />
                </button>
                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                  {selectedUser.profilePicture ? (
                    <img src={selectedUser.profilePicture} alt="" className="w-full h-full rounded-full object-cover" />
                  ) : (
                    <FiUser className="text-red-600" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">{selectedUser.name}</p>
                  <p className="text-[10px] text-red-600 font-medium capitalize">
                    {selectedUser.role.replace(/_/g, ' ').toLowerCase()}
                  </p>
                </div>
              </div>

              {/* Message List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
                {loading ? (
                  <div className="flex justify-center py-8"><div className="w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin" /></div>
                ) : (
                  messages.map((msg, idx) => {
                    const isMe = msg.sender._id === user._id;
                    return (
                      <div key={idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[75%] rounded-2xl p-3 shadow-sm ${
                          isMe ? 'bg-red-600 text-white rounded-tr-none' : 'bg-white text-gray-800 border border-gray-100 rounded-tl-none'
                        }`}>
                          <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                          <div className={`text-[10px] mt-1 flex items-center gap-1 ${isMe ? 'text-red-100 justify-end' : 'text-gray-400'}`}>
                            <FiClock size={10} />
                            {formatTime(msg.createdAt)}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-50 bg-white">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500 transition-all"
                  />
                  <button
                    type="submit"
                    disabled={!newMessage.trim()}
                    className="bg-red-600 text-white p-2.5 rounded-xl hover:bg-red-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-red-100"
                  >
                    <FiSend size={20} />
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-gray-50/30">
              <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mb-4">
                <FiMessageSquare size={32} className="text-red-400" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">Your Conversations</h3>
              <p className="text-sm text-gray-500 max-w-xs mt-2">
                Select a conversation from the sidebar to start chatting with donors, hospitals, or admins.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Messages;
