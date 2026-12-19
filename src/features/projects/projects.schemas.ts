import { z } from 'zod';

export const createProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'O nome do projeto deve ter pelo menos 2 caracteres.')
    .max(150, 'Máximo de 150 caracteres.'),
  description: z.string().trim().max(2000, 'Máximo de 2000 caracteres.').optional(),
  universeName: z.string().trim().max(120, 'Máximo de 120 caracteres.').optional(),
  planet1: z.string().trim().min(1, 'Informe o nome do Planeta 1.').max(120),
  planet2: z.string().trim().min(1, 'Informe o nome do Planeta 2.').max(120),
  planet3: z.string().trim().min(1, 'Informe o nome do Planeta 3.').max(120),
  planet4: z.string().trim().min(1, 'Informe o nome do Planeta 4.').max(120),
  planet5: z.string().trim().min(1, 'Informe o nome do Planeta 5.').max(120),
});

export const updateProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'O nome do projeto deve ter pelo menos 2 caracteres.')
    .max(150),
  description: z.string().trim().max(2000).optional(),
});

export const createInviteSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Informe um e-mail válido ou deixe em branco para gerar um link genérico.')
    .max(255)
    .or(z.literal('')),
  role: z.enum(['ADMIN', 'EDITOR', 'VIEWER', 'PLAYER']),
  maxUses: z.coerce.number().int().min(1, 'Mínimo 1 uso.').max(100, 'Máximo 100 usos.'),
  expiresInHours: z.coerce
    .number()
    .int()
    .min(1, 'Mínimo 1 hora.')
    .max(720, 'Máximo 720 horas (30 dias).'),
});

export const calendarMonthSchema = z.object({
  name: z.string().trim().min(1, 'Nome do mês obrigatório.').max(60),
  days: z.coerce.number().int().min(1, 'Mínimo 1 dia.').max(1000, 'Máximo 1000 dias.'),
});

export const calendarConfigSchema = z.object({
  yearZeroLabel: z.string().trim().min(1, 'Obrigatório.').max(100),
  beforeZeroSuffix: z.string().trim().min(1, 'Obrigatório.').max(20),
  afterZeroSuffix: z.string().trim().min(1, 'Obrigatório.').max(20),
  months: z
    .array(calendarMonthSchema)
    .min(1, 'O calendário deve ter ao menos 1 mês.')
    .max(36, 'O calendário suporta no máximo 36 meses.'),
});

export const updateWorldSchema = z.object({
  name: z.string().trim().min(1, 'Nome obrigatório.').max(120),
  description: z.string().trim().max(4000).optional(),
  calendarConfig: calendarConfigSchema,
});

export type CreateProjectFormValues = z.infer<typeof createProjectSchema>;
export type UpdateProjectFormValues = z.infer<typeof updateProjectSchema>;
export type CreateInviteFormValues = z.infer<typeof createInviteSchema>;
export type UpdateWorldFormValues = z.infer<typeof updateWorldSchema>;
