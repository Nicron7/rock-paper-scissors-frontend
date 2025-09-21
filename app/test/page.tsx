import LoaderCard from "../components/LoaderCard";

export default function Test() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <LoaderCard countDown={3} />
    </div>
  );
}
