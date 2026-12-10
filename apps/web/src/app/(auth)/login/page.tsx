import Image from 'next/image';
import { redirect } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { Footer } from '@/components/footer';
import { getSession } from '@/lib/auth';
import { LoginForm } from './_components/login-form';

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect('/dashboard');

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
            <CardDescription>Nómina · Alimentos Munchy, C.A.</CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm />
          </CardContent>
        </Card>
      </div>
      <Footer />
    </main>
  );
}
