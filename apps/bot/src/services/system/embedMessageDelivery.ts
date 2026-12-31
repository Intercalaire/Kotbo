import type { AttachmentBuilder, EmbedBuilder, GuildTextBasedChannel, MessageMentionOptions } from 'discord.js';

export type EmbedMessage = {
  content?: string;
  embeds?: EmbedBuilder[];
  files?: AttachmentBuilder[];
  allowedMentions?: MessageMentionOptions;
  /** Pièce jointe que le créateur pose lui-même : l'ancienne part avec la modification. */
  replacedFile: string;
};

export type EmbedDelivery = { messageId: string } | { error: string; status: 400 | 404 | 500 };

/**
 * Envoie le message du créateur d'embeds, ou modifie celui qui est désigné.
 *
 * Une modification impossible n'est jamais rattrapée par un nouvel envoi :
 * l'annonce partait alors en double dans le salon pendant que le dashboard
 * affichait « Message modifié ».
 */
export async function deliverEmbedMessage(
  channel: GuildTextBasedChannel,
  messageId: string | null | undefined,
  { replacedFile, ...message }: EmbedMessage,
): Promise<EmbedDelivery> {
  if (!messageId) {
    const sent = await channel.send(message).catch(() => null);
    return sent
      ? { messageId: sent.id }
      : { error: "Le bot n'a pas pu envoyer ou modifier le message (vérifiez ses permissions).", status: 500 };
  }

  const existing = await channel.messages.fetch(messageId).catch(() => null);
  if (!existing) {
    return { error: "Message introuvable dans ce salon : vérifiez son identifiant, ou videz le champ pour en envoyer un nouveau.", status: 404 };
  }

  const edited = await existing.edit({
    ...message,
    // Discord garde ce qu'on ne lui envoie pas : retirer le texte ou l'embed
    // doit donc être dit, sinon l'ancien reste sous le message modifié.
    content: message.content ?? '',
    embeds: message.embeds ?? [],
    attachments: [...existing.attachments.values()].filter((attachment) => attachment.name !== replacedFile),
  }).catch(() => null);
  return edited
    ? { messageId: edited.id }
    : { error: "Le bot n'a pas pu modifier ce message : il ne peut modifier que ceux qu'il a envoyés.", status: 400 };
}
