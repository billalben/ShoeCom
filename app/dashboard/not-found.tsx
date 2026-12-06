import { NotFoundState } from "@/components/ErrorState";

export default function DashboardNotFound() {
  return (
    <NotFoundState
      title="Not found"
      message="This item doesn't exist. It may have been deleted."
      href="/dashboard"
      label="Back to dashboard"
    />
  );
}
