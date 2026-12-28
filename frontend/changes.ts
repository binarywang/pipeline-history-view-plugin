interface Commit {
  commitId: string
  msg: string
  author?: { fullName: string }
  paths?: { editType: string; file: string }[]
}

interface Report {
  changeSets: { kind: string; items: Commit[] }[]
  actions?: { lastBuiltRevision?: { SHA1: string } }[]
}

export function gitChanges(data: Report) {
  const commits = data.changeSets.filter((set) => set.kind === 'git').flatMap((set) => set.items)
  const revisions = new Set(data.actions?.map((a) => a.lastBuiltRevision?.SHA1).filter(Boolean))
  return { commits, revisions: [...revisions].join(', ') }
}
