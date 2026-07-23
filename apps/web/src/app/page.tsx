"use client";

import { useEffect, useState } from "react";
export default function Home() {
  const [status, setStatus] = useState("Looking👀");
  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/health`)
      .then((res) => res.json())
      .then((data) => setStatus(data.status))
      .catch(() => setStatus("Error❌"));
  }, []);
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-black text-white">
      <h1 className="text-6xl font-bold tracking-wide">Robin</h1>
      <p className="mt-4 text-xl text-gray-300">
        Status: <span className="font-semibold text-green-400">{status}</span>
      </p>
    </main>
  );
}
