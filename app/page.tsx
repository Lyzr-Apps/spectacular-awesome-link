'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Menu, X, Settings, Plus, Moon, Sun, Trash2, Send } from 'lucide-react'

interface Message {
  id: string
  type: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface Conversation {
  id: string
  title: string
  messages: Message[]
  lastUpdated: Date
}

export default function HomePage() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [theme, setTheme] = useState<'light' | 'dark'>('dark')
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const AGENT_ID = '6937cb5ce6ce9b78c389bb4d'

  // Initialize with welcome conversation
  useEffect(() => {
    if (conversations.length === 0) {
      const welcomeConversation: Conversation = {
        id: Date.now().toString(),
        title: 'Welcome',
        messages: [
          {
            id: '1',
            type: 'assistant',
            content: 'Hello! I\'m your Knowledge Assistant. I\'m here to help you with any questions you might have. Feel free to ask me anything!',
            timestamp: new Date(),
          },
        ],
        lastUpdated: new Date(),
      }
      setConversations([welcomeConversation])
      setCurrentConversationId(welcomeConversation.id)
    }
  }, [])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [conversations])

  const currentConversation = conversations.find((c) => c.id === currentConversationId)

  const createNewChat = () => {
    const newConversation: Conversation = {
      id: Date.now().toString(),
      title: 'New Conversation',
      messages: [],
      lastUpdated: new Date(),
    }
    setConversations([newConversation, ...conversations])
    setCurrentConversationId(newConversation.id)
  }

  const deleteConversation = (id: string) => {
    const filtered = conversations.filter((c) => c.id !== id)
    setConversations(filtered)
    if (currentConversationId === id) {
      setCurrentConversationId(filtered[0]?.id || null)
    }
  }

  const clearAllHistory = () => {
    setConversations([])
    setCurrentConversationId(null)
  }

  const generateConversationTitle = (firstMessage: string): string => {
    const maxLength = 30
    const trimmed = firstMessage.substring(0, maxLength).trim()
    return trimmed.length < firstMessage.length ? trimmed + '...' : trimmed
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!inputValue.trim() || !currentConversationId) return

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: inputValue,
      timestamp: new Date(),
    }

    setConversations((prevConversations) =>
      prevConversations.map((conv) => {
        if (conv.id === currentConversationId) {
          const updatedMessages = [...conv.messages, userMessage]
          const title = conv.title === 'New Conversation'
            ? generateConversationTitle(inputValue)
            : conv.title
          return {
            ...conv,
            messages: updatedMessages,
            title,
            lastUpdated: new Date(),
          }
        }
        return conv
      })
    )

    setInputValue('')
    setIsLoading(true)

    try {
      const conversationHistory = currentConversation?.messages || []
      const messages = conversationHistory.map((msg) => ({
        role: msg.type === 'user' ? 'user' : 'assistant',
        content: msg.content,
      }))

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: inputValue,
          agent_id: AGENT_ID,
          conversation_history: messages,
        }),
      })

      const data = await response.json()

      if (data.success) {
        const assistantResponse = data.response?.result
          ?? data.response?.text
          ?? data.response?.content
          ?? (typeof data.response === 'string' ? data.response : null)
          ?? data.raw_response
          ?? 'I apologize, I could not generate a response.'

        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'assistant',
          content: assistantResponse,
          timestamp: new Date(),
        }

        setConversations((prevConversations) =>
          prevConversations.map((conv) =>
            conv.id === currentConversationId
              ? {
                  ...conv,
                  messages: [...conv.messages, assistantMessage],
                  lastUpdated: new Date(),
                }
              : conv
          )
        )
      } else {
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'assistant',
          content: 'Sorry, I encountered an error while processing your request. Please try again.',
          timestamp: new Date(),
        }
        setConversations((prevConversations) =>
          prevConversations.map((conv) =>
            conv.id === currentConversationId
              ? {
                  ...conv,
                  messages: [...conv.messages, errorMessage],
                  lastUpdated: new Date(),
                }
              : conv
          )
        )
      }
    } catch (error) {
      console.error('Error sending message:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: 'Sorry, I encountered an error while processing your request. Please try again.',
        timestamp: new Date(),
      }
      setConversations((prevConversations) =>
        prevConversations.map((conv) =>
          conv.id === currentConversationId
            ? {
                ...conv,
                messages: [...conv.messages, errorMessage],
                lastUpdated: new Date(),
              }
            : conv
        )
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className={`min-h-screen flex ${theme === 'dark' ? 'bg-gray-900' : 'bg-white'}`}>
      {/* Sidebar */}
      <div
        className={`${
          sidebarOpen ? 'w-64' : 'w-0'
        } transition-all duration-300 ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-gray-100 border-gray-200'} border-r overflow-hidden flex flex-col`}
      >
        <div className="p-4 border-b border-gray-700">
          <Button
            onClick={createNewChat}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center gap-2"
          >
            <Plus size={18} />
            New Chat
          </Button>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-2 space-y-2">
            {conversations.length === 0 ? (
              <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'} p-2`}>
                No conversations yet
              </p>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.id}
                  onClick={() => setCurrentConversationId(conv.id)}
                  className={`p-3 rounded-lg cursor-pointer transition-colors ${
                    currentConversationId === conv.id
                      ? theme === 'dark'
                        ? 'bg-blue-600 text-white'
                        : 'bg-blue-500 text-white'
                      : theme === 'dark'
                        ? 'hover:bg-gray-700 text-gray-300'
                        : 'hover:bg-gray-200 text-gray-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{conv.title}</p>
                      <p className={`text-xs mt-1 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        {conv.messages.length} messages
                      </p>
                    </div>
                    {conversations.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          deleteConversation(conv.id)
                        }}
                        className={`p-1 rounded ${theme === 'dark' ? 'hover:bg-gray-600' : 'hover:bg-gray-300'}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className={`border-b ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} px-6 py-4 flex items-center justify-between`}>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className={`p-2 rounded-lg transition-colors ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-200'}`}
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <h1 className={`text-xl font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              Knowledge Assistant
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className={`p-2 rounded-lg transition-colors ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-200'}`}
            >
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button
              onClick={() => setSettingsOpen(true)}
              className={`p-2 rounded-lg transition-colors ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-200'}`}
            >
              <Settings size={20} />
            </button>
          </div>
        </div>

        {/* Chat Messages */}
        <ScrollArea className="flex-1 p-6">
          <div className="max-w-3xl mx-auto space-y-4">
            {currentConversation?.messages.length === 0 ? (
              <div className="text-center py-20">
                <p className={`text-lg ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  Start a new conversation by typing a message below
                </p>
              </div>
            ) : (
              currentConversation?.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-md px-4 py-3 rounded-lg ${
                      msg.type === 'user'
                        ? 'bg-blue-600 text-white rounded-br-none'
                        : theme === 'dark'
                          ? 'bg-gray-700 text-gray-100 rounded-bl-none'
                          : 'bg-gray-200 text-gray-900 rounded-bl-none'
                    }`}
                  >
                    <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                      {msg.content}
                    </p>
                    <p className={`text-xs mt-2 ${msg.type === 'user' ? 'text-blue-100' : theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                      {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))
            )}
            {isLoading && (
              <div className="flex justify-start">
                <div className={`px-4 py-3 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'} rounded-bl-none`}>
                  <div className="flex gap-2">
                    <div className={`w-2 h-2 rounded-full animate-bounce ${theme === 'dark' ? 'bg-gray-400' : 'bg-gray-600'}`}></div>
                    <div className={`w-2 h-2 rounded-full animate-bounce delay-100 ${theme === 'dark' ? 'bg-gray-400' : 'bg-gray-600'}`}></div>
                    <div className={`w-2 h-2 rounded-full animate-bounce delay-200 ${theme === 'dark' ? 'bg-gray-400' : 'bg-gray-600'}`}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className={`border-t ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} p-6`}>
          <form onSubmit={handleSendMessage} className="max-w-3xl mx-auto flex gap-3">
            <Input
              type="text"
              placeholder="Type your message..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={isLoading || !currentConversationId}
              className={`flex-1 ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400' : 'bg-gray-100 border-gray-300 text-gray-900'}`}
              maxLength={4000}
            />
            <Button
              type="submit"
              disabled={isLoading || !inputValue.trim() || !currentConversationId}
              className="bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send size={18} />
            </Button>
          </form>
          <p className={`text-xs mt-2 text-right ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            {inputValue.length}/4000
          </p>
        </div>
      </div>

      {/* Settings Dialog */}
      <AlertDialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <AlertDialogContent className={`${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white'}`}>
          <AlertDialogTitle className={theme === 'dark' ? 'text-white' : 'text-gray-900'}>
            Settings
          </AlertDialogTitle>
          <AlertDialogDescription className={theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}>
            <div className="space-y-4">
              <div>
                <p className="font-medium mb-2">Theme</p>
                <div className="flex gap-2">
                  <Button
                    variant={theme === 'light' ? 'default' : 'outline'}
                    onClick={() => setTheme('light')}
                    className="flex-1"
                  >
                    Light
                  </Button>
                  <Button
                    variant={theme === 'dark' ? 'default' : 'outline'}
                    onClick={() => setTheme('dark')}
                    className="flex-1"
                  >
                    Dark
                  </Button>
                </div>
              </div>
              <div>
                <p className="font-medium mb-2">Conversation History</p>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" className="w-full">
                      Clear All History
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className={`${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white'}`}>
                    <AlertDialogTitle className={theme === 'dark' ? 'text-white' : 'text-gray-900'}>
                      Clear all conversation history?
                    </AlertDialogTitle>
                    <AlertDialogDescription className={theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}>
                      This action cannot be undone. All conversations will be permanently deleted.
                    </AlertDialogDescription>
                    <div className="flex gap-2 justify-end">
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={clearAllHistory}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        Clear All
                      </AlertDialogAction>
                    </div>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
              <div className={`p-3 rounded ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'}`}>
                <p className="text-sm font-medium">About</p>
                <p className="text-xs mt-1 text-gray-400">Knowledge Assistant Chatbot v1.0</p>
              </div>
            </div>
          </AlertDialogDescription>
          <div className="flex gap-2 justify-end mt-4">
            <AlertDialogCancel>Close</AlertDialogCancel>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
