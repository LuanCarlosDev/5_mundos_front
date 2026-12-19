import { z } from 'zod';

const envSchema = z.object({
  VITE_API_URL: z.string().url().default('http://localhost:3000/api/v1'),
  VITE_WS_URL: z.string().url().default('http://localhost:3000'),
});

const rawEnv = {
  VITE_API_URL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1',
  VITE_WS_URL: import.meta.env.VITE_WS_URL || 'http://localhost:3000',
};

const parsed = envSchema.safeParse(rawEnv);

if (!parsed.success) {
  const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
  throw new Error(`Variáveis de ambiente inválidas: ${details}`);
}

export const env = {
  apiUrl: parsed.data.VITE_API_URL.replace(/\/+$/, ''),
  wsUrl: parsed.data.VITE_WS_URL.replace(/\/+$/, ''),
} as const;
