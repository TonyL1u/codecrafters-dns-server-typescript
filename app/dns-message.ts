import { QTypeEnum, QClassEnum } from './types';

interface DNSHeader {
	/**
	 * **Packet Identifier**
	 *
	 * @size 16bits
	 * @description A random ID assigned to query packets. Response packets must reply with the same ID.
	 * @example 1234
	 */
	ID: number;
	/**
	 * **Query/Response Indicator**
	 *
	 * @size 1bit
	 * @description 1 for a reply packet, 0 for a question packet.
	 * @example 1
	 */
	QR: number;
	/**
	 * **Operation Code**
	 *
	 * @size 4bits
	 * @description Specifies the kind of query in a message.
	 * @example 0
	 */
	OPCODE: number;
	/**
	 * **Authoritative Answer**
	 *
	 * @size 1bit
	 * @description 1 if the responding server "owns" the domain queried, i.e., it's authoritative.
	 * @example 0
	 */
	AA: number;
	/**
	 * **Truncation**
	 *
	 * @size 1bit
	 * @description 1 if the message is larger than 512 bytes. Always 0 in UDP responses.
	 * @example 0
	 */
	TC: number;
	/**
	 * **Recursion Desired**
	 *
	 * @size 1bit
	 * @description Sender sets this to 1 if the server should recursively resolve this query, 0 otherwise.
	 * @example 0
	 */
	RD: number;
	/**
	 * **Recursion Available**
	 *
	 * @size 1bit
	 * @description Server sets this to 1 to indicate that recursion is available.
	 * @example 0
	 */
	RA: number;
	/**
	 * **Reserved**
	 *
	 * @size 3bits
	 * @description Used by DNSSEC queries. At inception, it was reserved for future use.
	 * @example 0
	 */
	Z: number;
	/**
	 * **Response Code**
	 *
	 * @size 4bits
	 * @description Response code indicating the status of the response.
	 * @example 0
	 */
	RCODE: number;
	/**
	 * **Question Count**
	 *
	 * @size 16bits
	 * @description Number of questions in the Question section.
	 * @example 0
	 */
	QDCOUNT: number;
	/**
	 * **Answer Record Count**
	 *
	 * @size 16bits
	 * @description Number of records in the Answer section.
	 * @example 0
	 */
	ANCOUNT: number;
	/**
	 * **Authority Record Count**
	 *
	 * @size 16bits
	 * @description Number of records in the Authority section.
	 * @example 0
	 */
	NSCOUNT: number;
	/**
	 * **Additional Record Count**
	 *
	 * @size 16bits
	 * @description Number of records in the Additional section.
	 * @example 0
	 */
	ARCOUNT: number;
}

interface DNSQuestion {
	name: string;
	type: QTypeEnum;
	class: QClassEnum;
}

interface DNSAnswer {}

const padZero = (source: number, maxLength: number) => {
	return source.toString(2).padEnd(maxLength, '0');
};

export class DNSMessage {
	#header?: DNSHeader;
	#questions?: DNSQuestion[];
	#answer?: DNSAnswer;

	constructor(data?: {
		header?: DNSHeader;
		questions?: DNSQuestion[];
		answer?: DNSAnswer;
	}) {
		const { header, questions, answer } = data || {};
		this.#header = header;
		this.#questions = questions;
		this.#answer = answer;
	}

	get header() {
		if (!this.#header) return Buffer.alloc(0);

		const header = Buffer.alloc(12); // header's size is 12 bytes

		header.writeUInt16BE(this.#header.ID, 0);

		let flags = 0;
		flags |= this.#header.QR << 15;
		flags |= this.#header.OPCODE << 11;
		flags |= this.#header.AA << 10;
		flags |= this.#header.TC << 9;
		flags |= this.#header.RA << 8;
		flags |= this.#header.RD << 7;
		flags |= this.#header.Z << 4;
		flags |= this.#header.RCODE << 0;
		header.writeUInt16BE(flags, 2);

		header.writeUInt16BE(this.#header.QDCOUNT, 4);
		header.writeUInt16BE(this.#header.ANCOUNT, 6);
		header.writeUInt16BE(this.#header.NSCOUNT, 8);
		header.writeUInt16BE(this.#header.ARCOUNT, 10);

		return header;
	}

	get questions() {
		if (!this.#questions) return Buffer.alloc(0);

		const questions = this.#questions.map(
			({ name, type, class: qClass }) => {
				const nameBuf = Buffer.concat(
					name
						.split('.')
						.map((label) =>
							Buffer.concat([
								Buffer.from([label.length]),
								Buffer.from(label)
							])
						)
				);
				const typeBuf = Buffer.alloc(2);
				typeBuf.writeUInt16BE(type);
				const classBuf = Buffer.alloc(2);
				classBuf.writeUInt16BE(qClass);

				return Buffer.concat([
					nameBuf,
					Buffer.from('\x00'),
					typeBuf,
					classBuf
				]);
			}
		);

		return Buffer.concat(questions);
	}

	toBuffer() {
		return Buffer.concat([this.header, this.questions]);
	}
}
