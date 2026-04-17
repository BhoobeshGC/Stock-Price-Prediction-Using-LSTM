import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white">
      <h2 className="text-4xl font-bold mb-4">Not Found</h2>
      <p className="text-zinc-400 mb-8">Could not find requested resource</p>
      <Link href="/" className="px-6 py-3 bg-[#00FF41] text-black font-medium rounded-lg hover:bg-[#00FF41]/80 transition-colors">
        Return Home
      </Link>
    </div>
  );
}
