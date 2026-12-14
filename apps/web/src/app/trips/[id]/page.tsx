import { TripItinerary } from "../_components/TripItinerary";

export default async function TripPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TripItinerary tripId={id} />;
}
