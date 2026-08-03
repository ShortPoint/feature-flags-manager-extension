import globals from "globals";
import pluginNoUnsanitized from "eslint-plugin-no-unsanitized";
import pluginSecurity from "eslint-plugin-security";
import tseslint from "typescript-eslint";

// Dedicated security-only pass, kept separate from eslint.config.js so security
// findings aren't mixed in with the style and react-hooks rules.
//
// eslint-plugin-security's recommended config sets every rule to "warn", so on its own
// it can never fail CI. These explicit severities mirror the shared ShortPoint security
// ruleset: high-confidence sinks are errors, heuristic rules stay warnings.
const securityRules = {
  "security/detect-buffer-noassert": "error",
  "security/detect-child-process": "error",
  "security/detect-disable-mustache-escape": "error",
  "security/detect-eval-with-expression": "error",
  "security/detect-new-buffer": "warn",
  "security/detect-no-csrf-before-method-override": "error",
  "security/detect-non-literal-fs-filename": "warn",
  "security/detect-non-literal-regexp": "warn",
  "security/detect-non-literal-require": "error",
  "security/detect-object-injection": "warn",
  "security/detect-possible-timing-attacks": "warn",
  "security/detect-pseudoRandomBytes": "error",
  "security/detect-unsafe-regex": "warn",
  "security/detect-bidi-characters": "warn",
  "no-unsanitized/property": "error",
  "no-unsanitized/method": "error"
};

export default tseslint.config(
  { ignores: ["dist"] },
  {
    files: ["**/*.{ts,tsx,js,jsx,mjs,cjs}"],
    languageOptions: {
      ecmaVersion: 2022,
      // The security rules are syntactic, so the parser only has to understand the
      // source. Without it the .ts/.tsx files fail to parse and go unchecked.
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: {
        ...globals.browser,
        chrome: "readonly"
      }
    },
    extends: [pluginSecurity.configs.recommended, pluginNoUnsanitized.configs.recommended],
    rules: securityRules
  }
);
