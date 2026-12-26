const config = {
    extends: [
        "@commitlint/config-conventional"
    ],
    rules: {
        "type-enum": [
            2,
            "always",
            [
                "build",
                "chore",
                "ci",
                "docs",
                "feat",
                "fix",
                "perf",
                "refactor",
                "revert",
                "style",
                "test",
                "design",
                "content",

                "arac",
                "gumruk",
                "kdv",
                "konsol",
                "telefon",
                "olustur",

                "araclar",

                "yazilar"
            ]
        ]
    }
};

// oxlint-disable-next-line import/no-default-export
export default config;
