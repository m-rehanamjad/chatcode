// // src/app/room/[id]/page.tsx
// "use client";

// import { useEffect, useState, use } from "react";
// import { useRouter } from "next/navigation";
// import { createClient } from "@/utils/supabase/client";
// import ReactMarkdown from "react-markdown";
// import remarkGfm from "remark-gfm";
// import Editor from "@monaco-editor/react";
// import { Send, LogOut, Code2, Users, Plus, X, Share, FileCode } from "lucide-react";
// import { useUser, UserButton } from "@clerk/nextjs";

// type Message = {
//   id: string;
//   room_id: string;
//   created_at: string;
//   content: string;
//   username: string;
// };

// type Room = {
//   id: string;
//   name: string;
// };

// // Define our Tab structure
// type EditorTab = {
//   id: string;
//   name: string;
//   content: string;
// };

// export default function CollaborativeWorkspace({ params }: { params: Promise<{ id: string }> }) {
//   const resolvedParams = use(params);
//   const roomId = resolvedParams.id;
  
//   const router = useRouter();
//   const supabase = createClient();
  
//   // Clerk Authentication
//   const { user, isLoaded } = useUser();
//   const actualUsername = user?.fullName || user?.firstName || "Anonymous Developer";

//   // Room State
//   const [room, setRoom] = useState<Room | null>(null);
//   const [messages, setMessages] = useState<Message[]>([]);
//   const [newMessage, setNewMessage] = useState("");

//   // Editor Tab State
//   const [tabs, setTabs] = useState<EditorTab[]>([
//     { id: "1", name: "main.py", content: "# Write your Python code here...\n\ndef hello_world():\n    print('Hello, team!')\n" }
//   ]);
//   const [activeTabId, setActiveTabId] = useState<string>("1");
//   const [editingTabId, setEditingTabId] = useState<string | null>(null);

//   useEffect(() => {
//     if (!isLoaded) return; // Wait for Clerk to load

//     const initRoom = async () => {
//       const { data: roomData, error: roomError } = await supabase
//         .from("rooms")
//         .select("*")
//         .eq("id", roomId)
//         .single();

//       if (roomError || !roomData) {
//         alert("Room not found.");
//         router.push("/");
//         return;
//       }
//       setRoom(roomData);

//       const { data: msgData } = await supabase
//         .from("messages")
//         .select("*")
//         .eq("room_id", roomId)
//         .order("created_at", { ascending: true });

//       if (msgData) setMessages(msgData);
//     };

//     initRoom();

//     const channel = supabase.channel(`room:${roomId}`);

//     channel
//       .on(
//         "postgres_changes",
//         { event: "INSERT", schema: "public", table: "messages", filter: `room_id=eq.${roomId}` },
//         (payload) => setMessages((prev) => [...prev, payload.new as Message])
//       )
//       .on(
//         "postgres_changes",
//         { event: "DELETE", schema: "public", table: "rooms", filter: `id=eq.${roomId}` },
//         () => {
//           alert("Session ended.");
//           router.push("/");
//         }
//       )
//       .subscribe();

//     return () => {
//       supabase.removeChannel(channel);
//     };
//   }, [roomId, router, supabase, isLoaded]);

//   // --- Chat Functions ---
//   const handleSendMessage = async (e?: React.FormEvent) => {
//     if (e) e.preventDefault();
//     if (!newMessage.trim() || !user) return;

//     const contentToSend = newMessage;
//     setNewMessage("");

//     await supabase.from("messages").insert([{ 
//       room_id: roomId, 
//       content: contentToSend, 
//       username: actualUsername
//     }]);
//   };

//   const shareCurrentCode = async () => {
//     if (!activeTab || !user) return;
    
//     // Create a JSON payload for the code share
//     const payload = JSON.stringify({
//       type: "code_share",
//       filename: activeTab.name,
//       code: activeTab.content,
//     });

//     await supabase.from("messages").insert([{ 
//       room_id: roomId, 
//       content: payload, 
//       username: actualUsername
//     }]);
//   };

//   const destroyRoom = async () => {
//     if (confirm("End session and delete all data?")) {
//       await supabase.from("rooms").delete().eq("id", roomId);
//     }
//   };

//   // --- Editor Tab Functions ---
//   const activeTab = tabs.find((t) => t.id === activeTabId);

//   const handleEditorChange = (value: string | undefined) => {
//     if (value === undefined) return;
//     setTabs((prev) =>
//       prev.map((tab) => (tab.id === activeTabId ? { ...tab, content: value } : tab))
//     );
//   };

//   const addNewTab = (name = "new_file.py", content = "") => {
//     const newId = Math.random().toString(36).substring(7);
//     setTabs((prev) => [...prev, { id: newId, name, content }]);
//     setActiveTabId(newId);
//   };

//   const closeTab = (e: React.MouseEvent, id: string) => {
//     e.stopPropagation(); // Prevent tab switch when clicking close
//     setTabs((prev) => {
//       const newTabs = prev.filter((t) => t.id !== id);
//       if (newTabs.length === 0) {
//         // Always keep at least one tab
//         const fallbackId = Math.random().toString(36).substring(7);
//         const fallbackTab = { id: fallbackId, name: "untitled.py", content: "" };
//         setActiveTabId(fallbackId);
//         return [fallbackTab];
//       }
//       if (activeTabId === id) {
//         setActiveTabId(newTabs[newTabs.length - 1].id); // Switch to last available tab
//       }
//       return newTabs;
//     });
//   };

//   const renameTab = (id: string, newName: string) => {
//     if (!newName.trim()) return;
//     setTabs((prev) => prev.map((tab) => (tab.id === id ? { ...tab, name: newName } : tab)));
//     setEditingTabId(null);
//   };

//   if (!isLoaded || !room) {
//     return <div className="flex items-center justify-center h-screen bg-[#1e1e1e] text-white">Loading Workspace...</div>;
//   }

//   return (
//     <div className="flex h-screen w-screen bg-[#1e1e1e] text-gray-300 overflow-hidden font-sans">
      
//       {/* LEFT PANEL: Editor Environment */}
//       <div className="flex-1 flex flex-col min-w-0 border-r border-gray-800">
        
//         {/* Editor Header & Tab Bar */}
//         <div className="h-10 bg-[#181818] flex items-center justify-between border-b border-gray-800 pr-4">
//           <div className="flex items-center h-full overflow-x-auto scrollbar-hide">
//             {tabs.map((tab) => (
//               <div
//                 key={tab.id}
//                 onClick={() => setActiveTabId(tab.id)}
//                 className={`flex items-center gap-2 px-4 h-full border-r border-gray-800 cursor-pointer min-w-[120px] max-w-[200px] group ${
//                   activeTabId === tab.id ? "bg-[#1e1e1e] border-t-2 border-t-blue-500 text-white" : "bg-[#2d2d2d] text-gray-400 hover:bg-[#252526]"
//                 }`}
//               >
//                 <Code2 size={14} className={activeTabId === tab.id ? "text-blue-400" : "text-gray-500"} />
                
//                 {editingTabId === tab.id ? (
//                   <input
//                     autoFocus
//                     defaultValue={tab.name}
//                     onBlur={(e) => renameTab(tab.id, e.target.value)}
//                     onKeyDown={(e) => e.key === "Enter" && renameTab(tab.id, e.currentTarget.value)}
//                     className="bg-[#1e1e1e] border border-blue-500 text-xs px-1 outline-none w-full text-white"
//                   />
//                 ) : (
//                   <span 
//                     onDoubleClick={() => setEditingTabId(tab.id)}
//                     className="text-xs truncate flex-1 select-none"
//                   >
//                     {tab.name}
//                   </span>
//                 )}
                
//                 <button onClick={(e) => closeTab(e, tab.id)} className="opacity-0 group-hover:opacity-100 hover:bg-gray-700 rounded p-0.5">
//                   <X size={12} />
//                 </button>
//               </div>
//             ))}
            
//             {/* Add Tab Button */}
//             <button onClick={() => addNewTab()} className="px-3 h-full hover:bg-[#2d2d2d] text-gray-400 flex items-center justify-center">
//               <Plus size={16} />
//             </button>
//           </div>

//           {/* Action Buttons */}
//           <div className="flex items-center gap-2">
//              <button 
//                 onClick={shareCurrentCode}
//                 className="flex items-center gap-2 bg-blue-600/20 text-blue-400 hover:bg-blue-600/40 px-3 py-1 rounded text-xs font-medium transition-colors"
//               >
//                 <Share size={12} /> Share Code
//               </button>
//           </div>
//         </div>
        
//         {/* Monaco Editor */}
//         <div className="flex-1 relative">
//           {activeTab ? (
//              <Editor
//              height="100%"
//              defaultLanguage={activeTab.name.split('.').pop() === 'js' ? 'javascript' : 'python'}
//              theme="vs-dark"
//              value={activeTab.content}
//              onChange={handleEditorChange}
//              options={{
//                minimap: { enabled: false },
//                fontSize: 14,
//                wordWrap: "on",
//                padding: { top: 16 },
//                scrollBeyondLastLine: false,
//              }}
//            />
//           ) : (
//             <div className="flex items-center justify-center h-full text-gray-500 text-sm">No files open</div>
//           )}
//         </div>
//       </div>

//       {/* RIGHT PANEL: Chat Application */}
//       <div className="w-[400px] flex flex-col bg-[#252526] flex-shrink-0">
//         {/* Chat Header */}
//         <div className="h-14 flex items-center justify-between px-4 border-b border-gray-800 bg-[#2d2d2d]">
//           <div className="flex items-center gap-2">
//             <Users size={18} className="text-gray-400" />
//             <span className="font-semibold text-gray-200">{room.name}</span>
//           </div>
//           <div className="flex items-center gap-3">
//             {/* Clerk User Button instead of manual input */}
//             <UserButton />
            
//             <button 
//               onClick={destroyRoom} 
//               className="text-red-400 hover:text-red-300 transition-colors p-1" 
//               title="End Session"
//             >
//               <LogOut size={18} />
//             </button>
//           </div>
//         </div>

//         {/* Chat Messages */}
//         <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 scrollbar-thin scrollbar-thumb-gray-700">
//           {messages.length === 0 && (
//             <div className="text-center text-gray-500 text-sm mt-10">No messages yet. Start collaborating!</div>
//           )}
          
//           {messages.map((msg) => {
//             const isMe = msg.username === actualUsername;
            
//             // Attempt to parse message as a Code Share JSON
//             let isCodeShare = false;
//             let codeData = { filename: "", code: "" };
//             try {
//               const parsed = JSON.parse(msg.content);
//               if (parsed.type === "code_share") {
//                 isCodeShare = true;
//                 codeData = parsed;
//               }
//             } catch (e) {
//               // It's a standard text/markdown message, do nothing
//             }

//             return (
//               <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
//                 <span className="text-[11px] text-gray-500 mb-1 px-1">{msg.username}</span>
                
//                 {isCodeShare ? (
//                   // Custom Code Card UI
//                   <div className="w-[85%] bg-[#1e1e1e] border border-gray-700 rounded-lg overflow-hidden flex flex-col shadow-lg">
//                     <div className="bg-[#2d2d2d] border-b border-gray-700 px-3 py-2 flex items-center justify-between">
//                       <div className="flex items-center gap-2 text-xs font-medium text-gray-300 truncate">
//                         <FileCode size={14} className="text-blue-400 shrink-0" />
//                         <span className="truncate">{codeData.filename}</span>
//                       </div>
//                     </div>
//                     <div className="p-3 bg-[#1e1e1e] text-xs font-mono text-gray-400 overflow-hidden relative">
//                        {/* Show a preview of the first 4 lines */}
//                       <pre className="m-0 max-h-[80px] overflow-hidden whitespace-pre-wrap">
//                         {codeData.code.split('\n').slice(0, 4).join('\n')}
//                         {codeData.code.split('\n').length > 4 && '\n...'}
//                       </pre>
//                       <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-[#1e1e1e] to-transparent" />
//                     </div>
//                     <div className="p-2 border-t border-gray-700 bg-[#252526]">
//                       <button
//                         onClick={() => addNewTab(codeData.filename, codeData.code)}
//                         className="w-full py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded transition-colors"
//                       >
//                         Open in Editor
//                       </button>
//                     </div>
//                   </div>
//                 ) : (
//                   // Standard Chat Bubble UI
//                   <div className={`p-3 rounded-lg max-w-[90%] text-sm ${isMe ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-[#3c3c3c] text-gray-200 rounded-tl-none'}`}>
//                     <div className="prose prose-invert prose-sm max-w-none prose-p:leading-snug prose-pre:bg-[#1e1e1e] prose-pre:border prose-pre:border-gray-700">
//                       <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
//                     </div>
//                   </div>
//                 )}
//               </div>
//             );
//           })}
//         </div>

//         {/* Chat Input */}
//         <div className="p-4 bg-[#2d2d2d] border-t border-gray-800">
//           <form onSubmit={handleSendMessage} className="relative flex items-end bg-[#1e1e1e] rounded-lg border border-gray-700 focus-within:border-blue-500 transition-colors">
//             <textarea
//               value={newMessage}
//               onChange={(e) => setNewMessage(e.target.value)}
//               onKeyDown={(e) => {
//                 if (e.key === 'Enter' && !e.shiftKey) {
//                   e.preventDefault();
//                   handleSendMessage();
//                 }
//               }}
//               placeholder="Type a message... (Markdown supported)"
//               className="flex-1 bg-transparent border-0 resize-none px-3 py-3 outline-none text-sm text-gray-200 max-h-32 min-h-[44px]"
//               rows={1}
//             />
//             <button 
//               type="submit" 
//               disabled={!newMessage.trim()} 
//               className="p-3 text-blue-500 hover:text-blue-400 disabled:text-gray-600 transition-colors"
//             >
//               <Send size={18} />
//             </button>
//           </form>
//           <div className="text-[10px] text-gray-500 mt-2 text-center">
//             Shift + Enter for new line
//           </div>
//         </div>
//       </div>

//     </div>
//   );
// }





// src/app/room/[id]/page.tsx
"use client";

import { useEffect, useState, use, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Editor from "@monaco-editor/react";
import { Send, LogOut, Code2, Users, Plus, X, Share, FileCode, Hash, Circle } from "lucide-react";
import { useUser, UserButton } from "@clerk/nextjs";

type Message = {
  id: string;
  room_id: string;
  created_at: string;
  content: string;
  username: string;
};

type Room = {
  id: string;
  name: string;
};

type EditorTab = {
  id: string;
  name: string;
  content: string;
};

// Deterministic color from username string
function getUserColor(name: string) {
  const colors = [
    "#60a5fa", "#34d399", "#f472b6", "#a78bfa",
    "#fb923c", "#38bdf8", "#facc15", "#4ade80",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

function getFileLanguage(filename: string) {
  const ext = filename.split(".").pop()?.toLowerCase();
  const map: Record<string, string> = {
    js: "javascript", ts: "typescript", tsx: "typescriptreact",
    jsx: "javascriptreact", py: "python", css: "css",
    html: "html", json: "json", md: "markdown",
  };
  return map[ext || ""] || "plaintext";
}

function getFileIcon(filename: string) {
  const ext = filename.split(".").pop()?.toLowerCase();
  const iconMap: Record<string, string> = {
    py: "🐍", js: "🟡", ts: "🔷", tsx: "⚛️",
    jsx: "⚛️", css: "🎨", html: "🌐", json: "📋", md: "📝",
  };
  return iconMap[ext || ""] || "📄";
}

function formatTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function CollaborativeWorkspace({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const roomId = resolvedParams.id;
  const router = useRouter();
  const supabase = createClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { user, isLoaded } = useUser();
  const actualUsername = user?.fullName || user?.firstName || "Anonymous Developer";

  const [room, setRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");

  const [tabs, setTabs] = useState<EditorTab[]>([
    { id: "1", name: "main.py", content: "# Write your Python code here...\n\ndef hello_world():\n    print('Hello, team!')\n" },
  ]);
  const [activeTabId, setActiveTabId] = useState<string>("1");
  const [editingTabId, setEditingTabId] = useState<string | null>(null);
  const [justShared, setJustShared] = useState(false);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!isLoaded) return;
    const initRoom = async () => {
      const { data: roomData, error: roomError } = await supabase
        .from("rooms").select("*").eq("id", roomId).single();
      if (roomError || !roomData) { alert("Room not found."); router.push("/"); return; }
      setRoom(roomData);
      const { data: msgData } = await supabase
        .from("messages").select("*").eq("room_id", roomId).order("created_at", { ascending: true });
      if (msgData) setMessages(msgData);
    };
    initRoom();
    const channel = supabase.channel(`room:${roomId}`);
    channel
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `room_id=eq.${roomId}` },
        (payload) => setMessages((prev) => [...prev, payload.new as Message]))
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "rooms", filter: `id=eq.${roomId}` },
        () => { alert("Session ended."); router.push("/"); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [roomId, router, supabase, isLoaded]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newMessage.trim() || !user) return;
    const contentToSend = newMessage;
    setNewMessage("");
    await supabase.from("messages").insert([{ room_id: roomId, content: contentToSend, username: actualUsername }]);
  };

  const shareCurrentCode = async () => {
    if (!activeTab || !user) return;
    const payload = JSON.stringify({ type: "code_share", filename: activeTab.name, code: activeTab.content });
    await supabase.from("messages").insert([{ room_id: roomId, content: payload, username: actualUsername }]);
    setJustShared(true);
    setTimeout(() => setJustShared(false), 2000);
  };

  const destroyRoom = async () => {
    if (confirm("End session and delete all data?")) {
      await supabase.from("rooms").delete().eq("id", roomId);
    }
  };

  const activeTab = tabs.find((t) => t.id === activeTabId);

  const handleEditorChange = (value: string | undefined) => {
    if (value === undefined) return;
    setTabs((prev) => prev.map((tab) => (tab.id === activeTabId ? { ...tab, content: value } : tab)));
  };

  const addNewTab = (name = "new_file.py", content = "") => {
    const newId = Math.random().toString(36).substring(7);
    setTabs((prev) => [...prev, { id: newId, name, content }]);
    setActiveTabId(newId);
  };

  const closeTab = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setTabs((prev) => {
      const newTabs = prev.filter((t) => t.id !== id);
      if (newTabs.length === 0) {
        const fallbackId = Math.random().toString(36).substring(7);
        const fallback = { id: fallbackId, name: "untitled.py", content: "" };
        setActiveTabId(fallbackId);
        return [fallback];
      }
      if (activeTabId === id) setActiveTabId(newTabs[newTabs.length - 1].id);
      return newTabs;
    });
  };

  const renameTab = (id: string, newName: string) => {
    if (!newName.trim()) return;
    setTabs((prev) => prev.map((tab) => (tab.id === id ? { ...tab, name: newName } : tab)));
    setEditingTabId(null);
  };

  if (!isLoaded || !room) {
    return (
      <div style={styles.loadingScreen}>
        <div style={styles.loadingContent}>
          <div style={styles.loadingSpinner} />
          <span style={styles.loadingText}>Joining workspace…</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <style>{globalStyles}</style>
      <div style={styles.root}>

        {/* ── TITLE BAR ── */}
        <div style={styles.titleBar}>
          <div style={styles.titleBarLeft}>
            <div style={styles.trafficLights}>
              <div style={{ ...styles.trafficDot, background: "#ff5f57" }} />
              <div style={{ ...styles.trafficDot, background: "#febc2e" }} />
              <div style={{ ...styles.trafficDot, background: "#28c840" }} />
            </div>
            <div style={styles.appLogo}>
              <Code2 size={14} color="#7c6af7" />
            </div>
            <span style={styles.roomTitle}>
              <Hash size={11} style={{ opacity: 0.5, marginRight: 3 }} />
              {room.name}
            </span>
          </div>
          <div style={styles.titleBarCenter}>
            <span style={styles.sessionPill}>
              <Circle size={7} fill="#34d399" color="#34d399" style={{ marginRight: 5 }} />
              Live Session
            </span>
          </div>
          <div style={styles.titleBarRight}>
            <UserButton />
            <button onClick={destroyRoom} style={styles.endBtn} title="End Session">
              <LogOut size={14} />
              <span>End</span>
            </button>
          </div>
        </div>

        {/* ── MAIN LAYOUT ── */}
        <div style={styles.body}>

          {/* LEFT: EDITOR */}
          <div style={styles.editorPanel}>
            {/* Tab Bar */}
            <div style={styles.tabBar}>
              <div style={styles.tabList}>
                {tabs.map((tab) => {
                  const isActive = activeTabId === tab.id;
                  return (
                    <div
                      key={tab.id}
                      onClick={() => setActiveTabId(tab.id)}
                      style={{
                        ...styles.tab,
                        ...(isActive ? styles.tabActive : styles.tabInactive),
                      }}
                      className="tab-item"
                    >
                      <span style={styles.tabIcon}>{getFileIcon(tab.name)}</span>
                      {editingTabId === tab.id ? (
                        <input
                          autoFocus
                          defaultValue={tab.name}
                          onBlur={(e) => renameTab(tab.id, e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && renameTab(tab.id, e.currentTarget.value)}
                          style={styles.tabRenameInput}
                        />
                      ) : (
                        <span
                          onDoubleClick={() => setEditingTabId(tab.id)}
                          style={styles.tabName}
                        >
                          {tab.name}
                        </span>
                      )}
                      <button
                        onClick={(e) => closeTab(e, tab.id)}
                        style={styles.tabClose}
                        className="tab-close-btn"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  );
                })}
                <button onClick={() => addNewTab()} style={styles.addTabBtn} title="New file">
                  <Plus size={14} />
                </button>
              </div>
              <button
                onClick={shareCurrentCode}
                style={{ ...styles.shareBtn, ...(justShared ? styles.shareBtnSuccess : {}) }}
              >
                <Share size={12} />
                {justShared ? "Shared!" : "Share"}
              </button>
            </div>

            {/* Monaco */}
            <div style={styles.editorWrapper}>
              {activeTab ? (
                <Editor
                  height="100%"
                  language={getFileLanguage(activeTab.name)}
                  theme="vs-dark"
                  value={activeTab.content}
                  onChange={handleEditorChange}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13.5,
                    fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                    fontLigatures: true,
                    wordWrap: "on",
                    padding: { top: 20, bottom: 20 },
                    scrollBeyondLastLine: false,
                    lineNumbersMinChars: 3,
                    renderLineHighlight: "gutter",
                    cursorBlinking: "smooth",
                    smoothScrolling: true,
                  }}
                />
              ) : (
                <div style={styles.emptyEditor}>No files open</div>
              )}
            </div>
          </div>

          {/* RIGHT: CHAT */}
          <div style={styles.chatPanel}>

            {/* Chat Header */}
            <div style={styles.chatHeader}>
              <div style={styles.chatHeaderLeft}>
                <div style={styles.channelIcon}>
                  <Users size={13} color="#7c6af7" />
                </div>
                <div>
                  <div style={styles.chatRoomName}>{room.name}</div>
                  <div style={styles.chatSubtitle}>{messages.length} messages</div>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div style={styles.messageList}>
              {messages.length === 0 && (
                <div style={styles.emptyState}>
                  <div style={styles.emptyStateIcon}>💬</div>
                  <div style={styles.emptyStateText}>No messages yet</div>
                  <div style={styles.emptyStateSubtext}>Start the conversation</div>
                </div>
              )}

              {messages.map((msg, i) => {
                const isMe = msg.username === actualUsername;
                const userColor = getUserColor(msg.username);
                const prevMsg = messages[i - 1];
                const sameUser = prevMsg && prevMsg.username === msg.username;

                let isCodeShare = false;
                let codeData = { filename: "", code: "" };
                try {
                  const parsed = JSON.parse(msg.content);
                  if (parsed.type === "code_share") { isCodeShare = true; codeData = parsed; }
                } catch {}

                return (
                  <div
                    key={msg.id}
                    style={{
                      ...styles.messageRow,
                      marginTop: sameUser ? 2 : 16,
                      alignItems: isMe ? "flex-end" : "flex-start",
                    }}
                  >
                    {!sameUser && (
                      <div style={styles.messageMeta}>
                        <span style={{ ...styles.messageAuthor, color: userColor }}>{msg.username}</span>
                        <span style={styles.messageTime}>{formatTime(msg.created_at)}</span>
                      </div>
                    )}

                    {isCodeShare ? (
                      <div style={styles.codeCard}>
                        <div style={styles.codeCardHeader}>
                          <FileCode size={13} color="#7c6af7" />
                          <span style={styles.codeCardFilename}>{codeData.filename}</span>
                          <span style={styles.codeCardBadge}>{getFileIcon(codeData.filename)}</span>
                        </div>
                        <div style={styles.codeCardPreview}>
                          <pre style={styles.codeCardPre}>
                            {codeData.code.split("\n").slice(0, 5).join("\n")}
                            {codeData.code.split("\n").length > 5 && "\n…"}
                          </pre>
                          <div style={styles.codeCardFade} />
                        </div>
                        <div style={styles.codeCardFooter}>
                          <button
                            onClick={() => addNewTab(codeData.filename, codeData.code)}
                            style={styles.openInEditorBtn}
                            className="open-editor-btn"
                          >
                            Open in Editor
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        style={{
                          ...styles.bubble,
                          ...(isMe ? styles.bubbleMe : styles.bubbleThem),
                        }}
                      >
                        <div style={styles.markdownWrapper} className="md-content">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div style={styles.inputArea}>
              <div style={styles.inputWrapper} className="chat-input-wrapper">
                <textarea
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSendMessage(); }
                  }}
                  placeholder="Message the team… (Markdown supported)"
                  style={styles.textarea}
                  className="chat-textarea"
                  rows={1}
                />
                <button
                  onClick={() => handleSendMessage()}
                  disabled={!newMessage.trim()}
                  style={{
                    ...styles.sendBtn,
                    ...(newMessage.trim() ? styles.sendBtnActive : styles.sendBtnDisabled),
                  }}
                  className="send-btn"
                >
                  <Send size={15} />
                </button>
              </div>
              <div style={styles.inputHint}>↵ Send &nbsp;·&nbsp; ⇧↵ New line</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────

const FONT_MONO = "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace";
const FONT_UI   = "'Inter var', 'Inter', system-ui, sans-serif";

const C = {
  bg:       "#0d0d0f",
  surface0: "#111114",
  surface1: "#16161a",
  surface2: "#1c1c21",
  surface3: "#22222a",
  border:   "rgba(255,255,255,0.06)",
  borderHi: "rgba(255,255,255,0.12)",
  accent:   "#7c6af7",
  accentDim:"rgba(124,106,247,0.15)",
  accentGlo:"rgba(124,106,247,0.25)",
  success:  "#34d399",
  text0:    "#f0eff8",
  text1:    "#a8a5bf",
  text2:    "#5c5a72",
};

const styles: Record<string, React.CSSProperties> = {
  root: {
    display: "flex", flexDirection: "column",
    height: "100vh", width: "100vw",
    background: C.bg, color: C.text0,
    fontFamily: FONT_UI, overflow: "hidden",
  },

  // Loading
  loadingScreen: {
    display: "flex", alignItems: "center", justifyContent: "center",
    height: "100vh", background: C.bg,
  },
  loadingContent: { display: "flex", flexDirection: "column", alignItems: "center", gap: 16 },
  loadingSpinner: {
    width: 32, height: 32,
    border: `2px solid ${C.surface3}`,
    borderTop: `2px solid ${C.accent}`,
    borderRadius: "50%",
    animation: "spin 0.8s linear infinite",
  },
  loadingText: { color: C.text1, fontSize: 13, fontFamily: FONT_UI, letterSpacing: "0.05em" },

  // Title Bar
  titleBar: {
    height: 44,
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "0 16px",
    background: C.surface0,
    borderBottom: `1px solid ${C.border}`,
    flexShrink: 0,
    userSelect: "none",
  },
  titleBarLeft: { display: "flex", alignItems: "center", gap: 12, flex: 1 },
  titleBarCenter: { display: "flex", justifyContent: "center", flex: 1 },
  titleBarRight: { display: "flex", alignItems: "center", gap: 12, flex: 1, justifyContent: "flex-end" },
  trafficLights: { display: "flex", gap: 6, alignItems: "center" },
  trafficDot: { width: 12, height: 12, borderRadius: "50%" },
  appLogo: {
    width: 26, height: 26,
    background: C.accentDim,
    borderRadius: 7,
    display: "flex", alignItems: "center", justifyContent: "center",
    border: `1px solid rgba(124,106,247,0.25)`,
  },
  roomTitle: {
    fontSize: 13, fontWeight: 500, color: C.text0,
    display: "flex", alignItems: "center", letterSpacing: "-0.01em",
  },
  sessionPill: {
    display: "flex", alignItems: "center",
    fontSize: 11, color: C.success,
    background: "rgba(52,211,153,0.1)",
    border: "1px solid rgba(52,211,153,0.2)",
    padding: "3px 10px", borderRadius: 20,
    letterSpacing: "0.04em", fontWeight: 500,
  },
  endBtn: {
    display: "flex", alignItems: "center", gap: 5,
    background: "rgba(239,68,68,0.1)",
    border: "1px solid rgba(239,68,68,0.2)",
    color: "#f87171",
    padding: "5px 10px", borderRadius: 7,
    fontSize: 12, fontWeight: 500, cursor: "pointer",
    transition: "all 0.15s",
  },

  // Layout
  body: {
    display: "flex", flex: 1, overflow: "hidden",
  },

  // Editor Panel
  editorPanel: {
    flex: 1, display: "flex", flexDirection: "column", overflow: "hidden",
    borderRight: `1px solid ${C.border}`,
  },
  tabBar: {
    height: 40, flexShrink: 0,
    display: "flex", alignItems: "center", justifyContent: "space-between",
    background: C.surface1,
    borderBottom: `1px solid ${C.border}`,
    paddingRight: 10,
  },
  tabList: {
    display: "flex", alignItems: "stretch", height: "100%",
    overflowX: "auto", flex: 1,
  },
  tab: {
    display: "flex", alignItems: "center", gap: 6,
    padding: "0 14px", cursor: "pointer",
    minWidth: 100, maxWidth: 180,
    fontSize: 12, fontFamily: FONT_MONO,
    borderRight: `1px solid ${C.border}`,
    transition: "background 0.15s",
    position: "relative",
    whiteSpace: "nowrap",
    userSelect: "none",
  },
  tabActive: {
    background: C.bg, color: C.text0,
    borderBottom: `2px solid ${C.accent}`,
  },
  tabInactive: {
    background: "transparent", color: C.text2,
  },
  tabIcon: { fontSize: 12, flexShrink: 0 },
  tabName: { overflow: "hidden", textOverflow: "ellipsis", flex: 1 },
  tabRenameInput: {
    background: C.surface3, border: `1px solid ${C.accent}`,
    color: C.text0, fontSize: 12, fontFamily: FONT_MONO,
    padding: "1px 4px", outline: "none", borderRadius: 3, width: "100%",
  },
  tabClose: {
    background: "none", border: "none", cursor: "pointer",
    color: C.text2, padding: 2, borderRadius: 3,
    display: "flex", alignItems: "center",
    opacity: 0, transition: "opacity 0.15s",
    flexShrink: 0,
  },
  addTabBtn: {
    display: "flex", alignItems: "center", justifyContent: "center",
    padding: "0 12px", background: "none", border: "none",
    color: C.text2, cursor: "pointer",
    height: "100%",
    transition: "color 0.15s",
    flexShrink: 0,
  },
  shareBtn: {
    display: "flex", alignItems: "center", gap: 6,
    background: C.accentDim,
    border: `1px solid rgba(124,106,247,0.3)`,
    color: C.accent,
    padding: "5px 12px", borderRadius: 7,
    fontSize: 12, fontWeight: 600, cursor: "pointer",
    transition: "all 0.2s", flexShrink: 0,
    letterSpacing: "0.01em",
  },
  shareBtnSuccess: {
    background: "rgba(52,211,153,0.15)",
    border: "1px solid rgba(52,211,153,0.3)",
    color: C.success,
  },
  editorWrapper: { flex: 1, position: "relative" },
  emptyEditor: {
    display: "flex", alignItems: "center", justifyContent: "center",
    height: "100%", color: C.text2, fontSize: 13,
  },

  // Chat Panel
  chatPanel: {
    width: 380, display: "flex", flexDirection: "column",
    background: C.surface1, flexShrink: 0,
  },
  chatHeader: {
    height: 56, flexShrink: 0,
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "0 18px",
    background: C.surface0,
    borderBottom: `1px solid ${C.border}`,
  },
  chatHeaderLeft: { display: "flex", alignItems: "center", gap: 10 },
  channelIcon: {
    width: 30, height: 30, borderRadius: 8,
    background: C.accentDim,
    border: `1px solid rgba(124,106,247,0.2)`,
    display: "flex", alignItems: "center", justifyContent: "center",
  },
  chatRoomName: { fontSize: 14, fontWeight: 600, color: C.text0, letterSpacing: "-0.01em" },
  chatSubtitle: { fontSize: 11, color: C.text2, marginTop: 1 },

  // Messages
  messageList: {
    flex: 1, overflowY: "auto",
    padding: "20px 16px",
    display: "flex", flexDirection: "column",
  },
  emptyState: {
    display: "flex", flexDirection: "column", alignItems: "center",
    justifyContent: "center", flex: 1,
    gap: 8, paddingTop: 60,
  },
  emptyStateIcon: { fontSize: 32, opacity: 0.4 },
  emptyStateText: { fontSize: 14, fontWeight: 600, color: C.text1 },
  emptyStateSubtext: { fontSize: 12, color: C.text2 },
  messageRow: {
    display: "flex", flexDirection: "column",
  },
  messageMeta: {
    display: "flex", alignItems: "baseline", gap: 7, marginBottom: 4,
  },
  messageAuthor: { fontSize: 12, fontWeight: 600, letterSpacing: "-0.01em" },
  messageTime: { fontSize: 10, color: C.text2 },
  bubble: {
    maxWidth: "82%", padding: "9px 13px",
    borderRadius: 12, fontSize: 13, lineHeight: 1.55,
  },
  bubbleMe: {
    alignSelf: "flex-end",
    background: `linear-gradient(135deg, #7c6af7, #6358d9)`,
    color: "#fff",
    borderBottomRightRadius: 4,
    boxShadow: `0 2px 12px ${C.accentGlo}`,
  },
  bubbleThem: {
    alignSelf: "flex-start",
    background: C.surface3,
    color: C.text0,
    borderBottomLeftRadius: 4,
    border: `1px solid ${C.border}`,
  },
  markdownWrapper: { all: "unset" as const },

  // Code Card
  codeCard: {
    width: "88%", alignSelf: "flex-start",
    background: C.surface0,
    border: `1px solid ${C.borderHi}`,
    borderRadius: 12, overflow: "hidden",
    boxShadow: "0 4px 24px rgba(0,0,0,0.4)",
  },
  codeCardHeader: {
    display: "flex", alignItems: "center", gap: 7,
    padding: "10px 14px",
    background: C.surface2,
    borderBottom: `1px solid ${C.border}`,
  },
  codeCardFilename: {
    fontSize: 12, fontFamily: FONT_MONO, color: C.text0,
    flex: 1, overflow: "hidden", whiteSpace: "nowrap",
  },
  codeCardBadge: { fontSize: 13 },
  codeCardPreview: { padding: "12px 14px", position: "relative", maxHeight: 90, overflow: "hidden" },
  codeCardPre: {
    margin: 0, fontSize: 11.5, fontFamily: FONT_MONO,
    color: "#9d9bb8", lineHeight: 1.6,
    whiteSpace: "pre-wrap", wordBreak: "break-word",
  },
  codeCardFade: {
    position: "absolute", bottom: 0, left: 0, right: 0, height: 36,
    background: `linear-gradient(to top, ${C.surface0}, transparent)`,
  },
  codeCardFooter: {
    padding: "10px 14px",
    background: C.surface2,
    borderTop: `1px solid ${C.border}`,
  },
  openInEditorBtn: {
    width: "100%", padding: "8px 0",
    background: C.accent,
    border: "none", borderRadius: 7,
    color: "#fff", fontSize: 12, fontWeight: 600,
    cursor: "pointer", transition: "all 0.15s",
    letterSpacing: "0.02em",
  },

  // Input Area
  inputArea: {
    padding: "12px 14px 14px",
    background: C.surface0,
    borderTop: `1px solid ${C.border}`,
  },
  inputWrapper: {
    display: "flex", alignItems: "flex-end",
    background: C.surface2,
    border: `1px solid ${C.border}`,
    borderRadius: 10, overflow: "hidden",
    transition: "border-color 0.2s",
  },
  textarea: {
    flex: 1, background: "transparent", border: "none",
    color: C.text0, fontSize: 13, fontFamily: FONT_UI,
    padding: "11px 12px", resize: "none", outline: "none",
    maxHeight: 120, lineHeight: 1.5,
  },
  sendBtn: {
    padding: "11px 13px",
    border: "none", cursor: "pointer",
    display: "flex", alignItems: "center",
    borderRadius: 8, margin: 4,
    transition: "all 0.15s",
  },
  sendBtnActive: {
    background: C.accent, color: "#fff",
    boxShadow: `0 0 12px ${C.accentGlo}`,
  },
  sendBtnDisabled: { background: "transparent", color: C.text2, cursor: "not-allowed" },
  inputHint: {
    fontSize: 10, color: C.text2,
    textAlign: "center" as const, marginTop: 7,
    letterSpacing: "0.03em",
  },
};

// ─── GLOBAL CSS ───────────────────────────────────────────────────────────────
const globalStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');

  * { box-sizing: border-box; margin: 0; padding: 0; }
  
  ::-webkit-scrollbar { width: 5px; height: 5px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
  ::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.2); }

  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  .tab-item:hover .tab-close-btn { opacity: 1 !important; }
  .tab-item:hover { background: rgba(255,255,255,0.04) !important; }

  .chat-input-wrapper:focus-within {
    border-color: rgba(124,106,247,0.5) !important;
    box-shadow: 0 0 0 3px rgba(124,106,247,0.1);
  }
  .chat-textarea::placeholder { color: #3d3b55; }

  .open-editor-btn:hover { background: #9585fa !important; transform: translateY(-1px); }

  .md-content p { color: inherit; font-size: 13px; line-height: 1.55; }
  .md-content code {
    background: rgba(0,0,0,0.3); padding: 1px 5px;
    border-radius: 4px; font-family: ${FONT_MONO}; font-size: 12px;
  }
  .md-content pre {
    background: rgba(0,0,0,0.4); padding: 10px 12px;
    border-radius: 7px; overflow-x: auto; margin: 6px 0;
    border: 1px solid rgba(255,255,255,0.07);
  }
  .md-content pre code { background: none; padding: 0; }
  .md-content strong { color: inherit; font-weight: 600; }
  .md-content a { color: #a594ff; text-decoration: underline; }
`;