'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-6 text-center">
      <h2 className="text-xl font-semibold">কিছু একটা ভুল হয়েছে</h2>
      <p className="text-sm text-muted-foreground">
        পেজটি লোড করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="rounded-md border px-4 py-2 text-sm font-medium"
      >
        আবার চেষ্টা করুন
      </button>
    </div>
  );
}