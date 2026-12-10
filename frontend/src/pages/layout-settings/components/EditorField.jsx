import Editor from "@monaco-editor/react";
import postcss from "postcss";
import selectorParser from "postcss-selector-parser";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

const MAX_CHARACTERS = 1000;
const MAX_LINES = 100;

const ALLOWED_CLASSES = new Set([
  "ghl-rw-root",
  "ghl-rw-header",
  "ghl-rw-content",
  "ghl-rw-place",
  "ghl-rw-card",
  "ghl-rw-text",
  "ghl-rw-stars",
  "ghl-rw-avatar",
  "ghl-rw-card-widget",
]);

const ALLOWED_TAGS = new Set([
  "media",
  "supports",
  "keyframes",
  "-webkit-keyframes",
]);

const KEYFRAME_SELECTORS =
  /^(?:from|to|(?:\d+(?:\.\d+)?|\.\d+)%)(?:\s*,\s*(?:from|to|(?:\d+(?:\.\d+)?|\.\d+)%))*$/i;

function getLineCount(css) {
  return css.split(/\r\n|\r|\n/).length;
}

function validateSelector(selector) {
  let validationError = "";
  let hasAllowedClass = false;

  try {
    selectorParser().astSync(selector).each((selectorNode) => {
      let selectorHasClass = false;

      selectorNode.walk((node) => {
        if (node.type === "class") {
          if (!ALLOWED_CLASSES.has(node.value)) {
            validationError = `Unsupported class ".${node.value}".`;
          } else {
            selectorHasClass = true;
            hasAllowedClass = true;
          }
          return;
        }

        if (node.type !== "combinator" && node.type !== "comment") {
          validationError =
            "Only the supported widget class selectors are allowed; HTML tags, IDs, and attribute selectors are not allowed.";
        }
      });

      if (!selectorHasClass) {
        validationError =
          "Each selector must include a supported widget class.";
      }
    });
  } catch (error) {
    if (error.name !== "SelectorError") {
      throw error;
    }
    return `Invalid CSS selector: ${error.message}`;
  }

  if (!hasAllowedClass && !validationError) {
    return "Each selector must include a supported widget class.";
  }

  return validationError;
}

function validateCss(css) {
  const characterCount = Array.from(css).length;
  if (characterCount > MAX_CHARACTERS) {
    return `CSS must be ${MAX_CHARACTERS} characters or fewer.`;
  }

  const lineCount = getLineCount(css);
  if (lineCount > MAX_LINES) {
    return `CSS must be ${MAX_LINES} lines or fewer.`;
  }

  let root;

  try {
    root = postcss.parse(css);
  } catch (error) {
    if (error.name !== "CssSyntaxError") {
      throw error;
    }
    return `Invalid CSS at line ${error.line}, column ${error.column}: ${error.reason}`;
  }

  let validationError = "";

  root.walk((node) => {
    if (validationError) return;

    if (node.type === "atrule") {
      const atRuleName = node.name.toLowerCase();
      const allowedAtRule = ALLOWED_TAGS.has(atRuleName);
      if (!allowedAtRule) {
        validationError = `Unsupported at-rule "@${node.name}" at line ${node.source.start.line}.`;
        return;
      }
      if (
        atRuleName === "keyframes" ||
        atRuleName === "-webkit-keyframes"
      ) {
        if (!node.params.trim()) {
          validationError = `Missing animation name at line ${node.source.start.line}.`;
          return;
        }
        if (!node.nodes) {
          validationError = `Missing keyframes block at line ${node.source.start.line}.`;
          return;
        }
      }
    }

    if (node.type !== "rule") return;

    const isKeyframeRule =
      node.parent.type === "atrule" &&
      ["keyframes", "-webkit-keyframes"].includes(
        node.parent.name.toLowerCase(),
      );
    if (isKeyframeRule) {
      if (!KEYFRAME_SELECTORS.test(node.selector.trim())) {
        validationError = `Invalid keyframe selector at line ${node.source.start.line}.`;
      }
      return;
    }

    validationError = validateSelector(node.selector);
  });

  return validationError;
}

const EditorField = forwardRef(function EditorField({ value = "", onChange }, ref) {
  const initialValue = value ?? "";
  const [draft, setDraft] = useState(initialValue);
  const [validationError, setValidationError] = useState(() =>
    validateCss(initialValue),
  );
  const lastAcceptedValueRef = useRef(initialValue);
  const draftRef = useRef(initialValue); // always the latest draft, even in stale closures

  useEffect(() => {
    const nextValue = value ?? "";
    if (nextValue === lastAcceptedValueRef.current) {
      return;
    }

    lastAcceptedValueRef.current = nextValue;
    draftRef.current = nextValue;
    setDraft(nextValue);
    setValidationError(validateCss(nextValue));
  }, [value]);

  const handleEditorChange = (nextValue) => {
    const css = nextValue || "";
    const error = validateCss(css);

    draftRef.current = css;
    setDraft(css);
    setValidationError(error);

    if (!error) {
      lastAcceptedValueRef.current = css;
      onChange?.(css);
    }
  };

  // Lets the component buttons append a snippet to the current draft.
  useImperativeHandle(ref, () => ({
    appendSnippet(snippet) {
      const current = draftRef.current;
      handleEditorChange(
        `${current.trimEnd()}${current.trim() ? "\n\n" : ""}${snippet}`,
      );
    },
  }));

  const characterCount = Array.from(draft).length;
  const lineCount = getLineCount(draft);

  return (
    <div>
      <div className="overflow-hidden rounded-sm border border-gray-200">
        <Editor
          height="30vh"
          language="css"
          value={draft}
          onChange={handleEditorChange}
          options={{
            automaticLayout: true,
            fontSize: 13,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            wordWrap: "on",
          }}
        />
      </div>
      <div className="mt-2 flex items-start justify-between gap-3 text-xs">
        {validationError ? (
          <p className="m-0 text-red-600" role="alert">
            {validationError}
          </p>
        ) : (
          <span />
        )}
        <p
          className={`m-0 shrink-0 ${
            validationError ? "text-red-600" : "text-gray-500"
          }`}
        >
          {characterCount}/{MAX_CHARACTERS} characters · {lineCount}/{MAX_LINES}{" "}
          lines
        </p>
      </div>
    </div>
  );
});

export default EditorField;
