import { Loader } from '@/components/ui/loader';

export default function Loading() {
  return (
    <div className="mx-auto max-w-[90rem] px-4 py-16 sm:px-6 lg:px-8">
      <Loader label="Loading page…" />
    </div>
  );
}
