import { type DNSHeader, type DNSAnswer, type DNSQuestion } from './types';

const createBigEndian = (size: number, value: number) => {
	const buffer = Buffer.alloc(size);
	buffer.writeUint16BE(value);

	return buffer;
};

export class DNSMessage {
	#header?: DNSHeader;
	#questions?: DNSQuestion[];
	#answers?: DNSAnswer[];

	constructor(data?: {
		header?: DNSHeader;
		questions?: DNSQuestion[];
		answers?: DNSAnswer[];
	}) {
		const { header, questions, answers } = data || {};
		this.#header = header;
		this.#questions = questions;
		this.#answers = answers;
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
		flags |= this.#header.RD << 8;
		flags |= this.#header.RA << 7;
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
			({ name, type, class: _class }) => {
				const nameBE = Buffer.concat(
					name
						.split('.')
						.map((label) =>
							Buffer.concat([
								Buffer.from([label.length]),
								Buffer.from(label)
							])
						)
				);
				const typeBE = createBigEndian(2, type);
				const classBE = createBigEndian(2, _class);

				return Buffer.concat([
					nameBE,
					Buffer.from('\x00'),
					typeBE,
					classBE
				]);
			}
		);

		return Buffer.concat(questions);
	}

	get answers() {
		if (!this.#answers) return Buffer.alloc(0);

		const answers = this.#answers.map(
			({ name, type, class: _class, ttl, length, data }) => {
				const nameBE = Buffer.concat(
					name
						.split('.')
						.map((label) =>
							Buffer.concat([
								Buffer.from([label.length]),
								Buffer.from(label)
							])
						)
				);
				const typeBE = createBigEndian(2, type);
				const classBE = createBigEndian(2, _class);
				const ttlBE = createBigEndian(4, ttl);
				const lengthBE = createBigEndian(2, length);
				const dataBE = Buffer.concat(
					data.split('.').map((seg) => Buffer.from([+seg]))
				);

				return Buffer.concat([
					nameBE,
					Buffer.from('\x00'),
					typeBE,
					classBE,
					ttlBE,
					lengthBE,
					dataBE
				]);
			}
		);

		return Buffer.concat(answers);
	}

	toBuffer() {
		return Buffer.concat([this.header, this.questions, this.answers]);
	}
}
