import { deleteBanner } from "@/app/actions";
import { SubmitButton } from "@/components/SubmitButtons";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";
import { notFound } from "next/navigation";
import prisma from "@/lib/db";

export const metadata = { title: "Delete banner" };

export default async function DeleteBannerRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const exists = await prisma.banner.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!exists) notFound();

  return (
    <div className="flex h-[80vh] w-full items-center justify-center">
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Are you absolutely sure?</CardTitle>
          <CardDescription>
            This action cannot be undone. This will permanently delete this
            banner and remove all data from our servers.
          </CardDescription>
        </CardHeader>
        <CardFooter className="flex w-full justify-between">
          <Link
            href="/dashboard/banner"
            className={buttonVariants({ variant: "secondary" })}
          >
            Cancel
          </Link>
          <form action={deleteBanner}>
            <input type="hidden" name="bannerId" value={id} />
            <SubmitButton variant="destructive" text="Delete Banner" />
          </form>
        </CardFooter>
      </Card>
    </div>
  );
}
