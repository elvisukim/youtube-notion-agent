import { Client } from '@notionhq/client';
import { buildPageBlocks, NotionPageInput } from './mapper';

export async function validateToken(token: string): Promise<boolean> {
  try {
    await new Client({ auth: token }).users.me({});
    return true;
  } catch {
    return false;
  }
}

export async function saveToNotion(
  token: string,
  targetId: string,
  input: NotionPageInput
): Promise<string> {
  const notion = new Client({ auth: token });
  const blocks = buildPageBlocks(input);
  const titleContent = [{ text: { content: input.title } }];

  // DB인지 페이지인지 판별
  let isDatabase = false;
  let dbTitleKey = '이름';
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = await notion.databases.retrieve({ database_id: targetId }) as any;
    isDatabase = true;
    const titleProp = Object.entries(db.properties ?? {}).find(([, v]) => (v as { type: string }).type === 'title');
    if (titleProp) dbTitleKey = titleProp[0];
  } catch {
    isDatabase = false;
  }

  const parent = isDatabase
    ? { database_id: targetId }
    : { page_id: targetId };

  const properties = isDatabase
    ? { [dbTitleKey]: { title: titleContent } }
    : { title: titleContent };

  const BATCH = 100;
  const firstBatch = blocks.slice(0, BATCH);
  const rest = blocks.slice(BATCH);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const page = await (notion.pages.create as any)({
    parent,
    properties,
    children: firstBatch,
  });

  for (let i = 0; i < rest.length; i += BATCH) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (notion.blocks.children.append as any)({ block_id: page.id, children: rest.slice(i, i + BATCH) });
  }

  return (page as { url: string }).url;
}
