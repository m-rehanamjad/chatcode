// src/app/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { useAuth, SignInButton, UserButton } from "@clerk/nextjs";

export default function Lobby() {
  const [roomName, setRoomName] = useState("");
  const [joinId, setJoinId] = useState("");
  const router = useRouter();
  const supabase = createClient();

  // 1. Import auth state from Clerk
  const { isLoaded, isSignedIn } = useAuth();

  const createRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomName.trim()) return;

    const { data, error } = await supabase
      .from("rooms")
      .insert([{ name: roomName }])
      .select()
      .single();

    if (data && !error) {
      router.push(`/room/${data.id}`);
    }
  };

  const joinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinId.trim()) router.push(`/room/${joinId.trim()}`);
  };

  // 2. Prevent UI flickering while Clerk loads the user's session
  if (!isLoaded) {
    return (
      <main className="flex h-screen items-center justify-center bg-[#1e1e1e] text-gray-400">
        Loading workspace...
      </main>
    );
  }

  return (
    <main className="flex flex-col items-center justify-center h-screen bg-[#1e1e1e] p-4 font-sans text-gray-200">
      <div className="absolute top-4 right-4">
        {/* 3. Programmatically render the UserButton */}
        {isSignedIn && <UserButton />}      </div>

      <div className="bg-[#252526] p-8 rounded-xl shadow-2xl border border-gray-800 w-full max-w-md space-y-8">
        <h1 className="text-3xl font-bold text-center text-white">DevWorkspace</h1>

        {/* 4. Use standard ternary logic instead of <SignedIn> / <SignedOut> */}
        {!isSignedIn ? (
          <div className="text-center space-y-4">
            <p className="text-gray-400 text-sm">Sign in to create or join a collaborative coding session.</p>
            <SignInButton mode="modal">
              <button className="w-full bg-blue-600 text-white font-medium py-2 rounded-lg hover:bg-blue-500 transition-colors">
                Sign In to Continue
              </button>
            </SignInButton>
          </div>
        ) : (
          <>
            {/* Create Room */}
            <form onSubmit={createRoom} className="space-y-3">
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Create a Workspace</h2>
              <input
                type="text"
                placeholder="Workspace Name (e.g., Backend API fix)"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                className="w-full bg-[#1e1e1e] border border-gray-700 rounded-lg px-4 py-2 text-white outline-none focus:border-blue-500 transition-colors"
              />
              <button type="submit" className="w-full bg-blue-600 text-white font-medium py-2 rounded-lg hover:bg-blue-500 transition-colors">
                Initialize Workspace
              </button>
            </form>

            <div className="border-t border-gray-800 my-6"></div>

            {/* Join Room */}
            <form onSubmit={joinRoom} className="space-y-3">
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Join Workspace</h2>
              <input
                type="text"
                placeholder="Paste Workspace ID here"
                value={joinId}
                onChange={(e) => setJoinId(e.target.value)}
                className="w-full bg-[#1e1e1e] border border-gray-700 rounded-lg px-4 py-2 text-white outline-none focus:border-blue-500 transition-colors"
              />
              <button type="submit" className="w-full bg-[#3c3c3c] text-white font-medium py-2 rounded-lg hover:bg-[#4a4a4a] transition-colors">
                Join Session
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}