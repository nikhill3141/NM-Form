import { Suspense } from "react";
import { FunctionalBuilder } from "~/components/nm/functional-builder";
import { ProtectedView } from "~/components/nm/protected-view";

export default function BuilderPage() {
  return (
    <ProtectedView>
      <main className="fixed inset-0 isolate flex h-dvh w-full flex-col overflow-hidden bg-[#f8fafc] dark:bg-[#06120d]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
          <div className="forest-scene absolute inset-0 opacity-35" />
          <div className="fog-layer absolute inset-0 opacity-70" />
          <div className="particle-field absolute inset-0 opacity-35" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(248,250,252,0.72),#f8fafc_88%)] dark:bg-[linear-gradient(180deg,rgba(6,18,13,0.58),#06120d_88%)]" />
        </div>

        <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden">
          <Suspense fallback={null}>
            <FunctionalBuilder />
          </Suspense>
        </div>
      </main>
    </ProtectedView>
  );
}
