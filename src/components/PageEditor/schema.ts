import { z } from 'zod'

const scalarFieldSchema = z.object({
  label: z.string(),
  key: z.string(),
  kind: z.literal('scalar'),
  value: z.string(),
})

const arrayFieldSchema = z.object({
  label: z.string(),
  key: z.string(),
  kind: z.literal('array'),
  items: z.array(z.string()),
})

const pageFieldSchema = z.discriminatedUnion('kind', [scalarFieldSchema, arrayFieldSchema])

export const pageFormSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  templateName: z.string().optional(),
  fields: z.array(pageFieldSchema),
  tags: z.array(
    z.object({
      key: z.string(),
      value: z.string(),
    }),
  ),
})

export type PageFormValues = z.infer<typeof pageFormSchema>
