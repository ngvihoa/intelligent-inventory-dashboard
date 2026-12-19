import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/api/ready')({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { getDatabase } = await import('../server/db/connection')
          await getDatabase()
            .selectNoFrom((expression) => [expression.val(1).as('ok')])
            .executeTakeFirst()
          return Response.json({
            status: 'ready',
            dependencies: { postgres: 'ok' },
          })
        } catch {
          return Response.json(
            {
              status: 'unavailable',
              dependencies: { postgres: 'unavailable' },
            },
            { status: 503 },
          )
        }
      },
    },
  },
})
