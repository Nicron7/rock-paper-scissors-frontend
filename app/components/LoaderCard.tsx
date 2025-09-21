export default function LoaderCard({ countDown }: { countDown: number }) {
  return (
    <div className="p-10 border-2 bg-slate-300 border-slate-600 rounded-xl w-100 flex flex-col items-center">
      <p className="text-xl text-center text-slate-700">¡Preparense!</p>
      <h2 className="text-4xl text-center font-bold text-slate-900">
        La partida comenzará en
      </h2>
      <div className="relative h-23 w-full mt-5">
        <p className="text-7xl font-bold text-slate-900 absolute top-1/2  left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          {countDown}
        </p>
        <div className="animate-spin rounded-full h-23 w-23 border-b-4 border-indigo-600 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"></div>
      </div>
    </div>
  );
}
