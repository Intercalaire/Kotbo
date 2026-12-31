import { describe, expect, mock, test } from 'bun:test';
import type { GuildTextBasedChannel } from 'discord.js';
import { deliverEmbedMessage } from '../../services/system/embedMessageDelivery.js';

/** Salon qui tient un seul message, `message-1`. */
function salon({ edit = async () => ({ id: 'message-1' }), send = async () => ({ id: 'message-2' }) }: {
  edit?: () => Promise<{ id: string }>;
  send?: () => Promise<{ id: string }>;
} = {}) {
  const envoyer = mock(send as (options: unknown) => Promise<{ id: string }>);
  const modifier = mock(edit as (options: unknown) => Promise<{ id: string }>);
  const channel = {
    send: envoyer,
    messages: {
      fetch: async (id: string) => {
        if (id !== 'message-1') throw new Error('Unknown Message');
        return {
          edit: modifier,
          attachments: new Map([['1', { name: 'banniere.png' }], ['2', { name: 'reglement.pdf' }]]),
        };
      },
    },
  } as unknown as GuildTextBasedChannel;
  return { channel, envoyer, modifier };
}

const embed = { title: 'Titre' } as never;
const message = (parts: { content?: string; embeds?: never[] }) => ({ ...parts, replacedFile: 'banniere.png' });

describe('envoi du créateur d\'embeds', () => {
  test('sans identifiant, un nouveau message part', async () => {
    const { channel, envoyer, modifier } = salon();
    expect(await deliverEmbedMessage(channel, null, message({ content: 'Bonjour' }))).toEqual({ messageId: 'message-2' });
    expect(envoyer).toHaveBeenCalledTimes(1);
    expect(modifier).not.toHaveBeenCalled();
  });

  test('modifier efface le texte et l\'embed retirés', async () => {
    const { channel, modifier } = salon();
    await deliverEmbedMessage(channel, 'message-1', message({ embeds: [embed] }));
    expect(modifier).toHaveBeenLastCalledWith(expect.objectContaining({ content: '', embeds: [embed] }));

    await deliverEmbedMessage(channel, 'message-1', message({ content: 'Texte seul' }));
    expect(modifier).toHaveBeenLastCalledWith(expect.objectContaining({ content: 'Texte seul', embeds: [] }));
  });

  test('l\'ancienne bannière est retirée, les autres pièces jointes restent', async () => {
    const { channel, modifier } = salon();
    await deliverEmbedMessage(channel, 'message-1', message({ content: 'Bonjour' }));
    expect(modifier).toHaveBeenLastCalledWith(expect.objectContaining({ attachments: [{ name: 'reglement.pdf' }] }));
  });

  test('un message introuvable est signalé, jamais republié', async () => {
    const { channel, envoyer } = salon();
    const resultat = await deliverEmbedMessage(channel, 'autre', message({ content: 'Bonjour' }));
    expect(resultat).toMatchObject({ status: 404, error: expect.stringContaining('introuvable') });
    expect(envoyer).not.toHaveBeenCalled();
  });

  test('une modification refusée par Discord est signalée, jamais republiée', async () => {
    const { channel, envoyer } = salon({ edit: async () => { throw new Error('Cannot edit a message authored by another user'); } });
    const resultat = await deliverEmbedMessage(channel, 'message-1', message({ content: 'Bonjour' }));
    expect(resultat).toMatchObject({ status: 400, error: expect.stringContaining('modifier') });
    expect(envoyer).not.toHaveBeenCalled();
  });

  test('un envoi refusé est signalé', async () => {
    const { channel } = salon({ send: async () => { throw new Error('Missing Permissions'); } });
    expect(await deliverEmbedMessage(channel, null, message({ content: 'Bonjour' }))).toMatchObject({ status: 500 });
  });
});
