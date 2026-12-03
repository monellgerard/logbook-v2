10:09:10.034 Running build in Washington, D.C., USA (East) – iad1
10:09:10.035 Build machine configuration: 2 cores, 8 GB
10:09:10.205 Cloning github.com/monellgerard/logbook-v2 (Branch: main, Commit: ddbb998)
10:09:11.144 Cloning completed: 939.000ms
10:09:11.380 Restored build cache from previous deployment (BWGbFJYrTPcHU8efraKaFWFLpZBv)
10:09:12.153 Running "vercel build"
10:09:12.166 Vercel CLI 68.0.0
10:09:12.567 Installing dependencies...
10:09:13.390 npm warn Unknown env config "cache-dir". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.
10:09:13.638 
10:09:13.639 up to date in 784ms
10:09:13.639 
10:09:13.639 41 packages are looking for funding
10:09:13.639   run `npm fund` for details
10:09:13.640 npm warn install-scripts 1 package has install scripts not yet covered by allowScripts:
10:09:13.641 npm warn install-scripts   esbuild@0.21.5 (postinstall: node install.js)
10:09:13.641 npm warn install-scripts
10:09:13.641 npm warn install-scripts Run `npm install-scripts ls` to review, or `npm install-scripts approve <pkg>` to allow.
10:09:13.673 Detected Next.js version: 16.4.2
10:09:13.690 Running "npm run build"
10:09:13.798 npm warn Unknown env config "cache-dir". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.
10:09:13.817 
10:09:13.817 > logbook@0.1.0 build
10:09:13.817 > next build
10:09:13.817 
10:09:14.586 ▲ Next.js 16.4.2 (Turbopack)
10:09:14.657   Applying modifyConfig from Vercel
10:09:14.663 ✓ Running next.config.mjs took 76ms
10:09:14.806 - Experiments (use with caution):
10:09:14.807   · serverActions
10:09:14.807 
10:09:14.854   Creating an optimized production build ...
10:09:17.508 ✓ Compiled successfully in 2.6s
10:09:17.526   Running TypeScript ...
10:09:21.992 src/app/(app)/dives/dive-form.tsx(270,24): error TS2365: Operator '>' cannot be applied to types '{ <T>(initialValue: T): RefObject<T>; <T>(initialValue: T | null): RefObject<T | null>; <T>(initialValue: T | undefined): RefObject<T | undefined>; }' and 'Map<any, any>'.
10:09:21.993 src/app/(app)/dives/dive-form.tsx(346,37): error TS2339: Property 'current' does not exist on type 'boolean'.
10:09:21.993 src/app/(app)/dives/dive-form.tsx(362,26): error TS2339: Property 'current' does not exist on type 'boolean'.
10:09:22.021 Failed to type check.
10:09:22.021 
10:09:22.096 Error: [BUILD_UTILS_SPAWN_1] Command "npm run build" exited with 1
