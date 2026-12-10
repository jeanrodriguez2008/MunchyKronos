import Image from 'next/image';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Footer } from '@/components/footer';
import { ResetPasswordForm } from './_components/reset-password-form';

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <main className="flex min-h-screen flex-col bg-muted/40">
      <div className="flex flex-1 items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <CardHeader className="items-center gap-4 text-center">
            <div className="relative h-10 w-full max-w-[16rem]">
              <Image
                src="/logo.jpeg"
                alt="MunchyKronos"
                fill
                priority
                sizes="256px"
                className="object-contain"
              />
            </div>
            <div className="space-y-1">
              <CardTitle className="text-xl">Restablecer contraseña</CardTitle>
              <CardDescription>Define una nueva contraseña para tu cuenta.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ResetPasswordForm token={token ?? ''} />
          </CardContent>
        </Card>
      </div>
      <Footer />
    </main>
  );
}
