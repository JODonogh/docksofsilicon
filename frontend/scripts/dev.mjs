import {spawn, spawnSync} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'
import {createServer} from 'vite'

const endpoint = 'http://127.0.0.1:8080/api/studies/price'

async function ready() {
  try {
    const response = await fetch(endpoint, {signal: AbortSignal.timeout(1500)})
    return response.ok && Array.isArray((await response.json()).markets)
  } catch {
    return false
  }
}

async function startStudy() {
  if (process.env.STUDY_API_URL || await ready()) return

  console.log('Starting the Spring price study on port 8080 (JDK 25). The first Gradle build can take a few minutes.')
  const windows = process.platform === 'win32'
  const wrapper = windows ? ['/d', '/c', 'gradlew.bat'] : ['gradlew']
  const gradle = spawn(windows ? 'cmd.exe' : 'sh',
    [...wrapper, 'bootRun', '--args=--spring.profiles.active=study --server.port=8080'], {
      cwd: new URL('../../backend/', import.meta.url), stdio: 'inherit',
    })

  // Only stop a backend started by this command. An IDE-managed instance is left alone.
  process.once('exit', () => {
    if (gradle.exitCode !== null || gradle.signalCode !== null) return
    if (windows) spawnSync('taskkill', ['/pid', String(gradle.pid), '/T', '/F'])
    else gradle.kill()
  })
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => process.exit())
  gradle.once('exit', code => {
    console.error('Spring stopped. Check JDK 25 and port 8080, or run npm run dev:ui for a separate backend.')
    process.exit(code || 1)
  })
  while (!await ready()) await delay(500)
}

await startStudy()
const vite = await createServer()
await vite.listen()
vite.printUrls()
vite.bindCLIShortcuts({print: true})
