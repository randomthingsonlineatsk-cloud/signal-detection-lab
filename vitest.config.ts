import { defineConfig, mergeConfig } from 'vitest/config'
import base from './vite.config.ts'

// Statistics over the whole seeded database; give the tests room on slow machines.
export default mergeConfig(base, defineConfig({ test: { testTimeout: 60000 } }))
