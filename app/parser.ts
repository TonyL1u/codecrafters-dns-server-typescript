import type { DNSHeader, DNSAnswer, DNSQuestion } from './types';

interface DNSParser<T> {
	encode: (data: T) => Buffer;
	decode: () => { data: T; offset: number };
}

const createBigEndian = (size: number, value: number) => {
	const buffer = Buffer.alloc(size);
	buffer.writeUint16BE(value);

	return buffer;
};

export class HeaderParser implements DNSParser<DNSHeader> {
	constructor(private data: Buffer) {}

	encode(data: DNSHeader) {
		const buffer = Buffer.alloc(12); // header's size is 12 bytes

		buffer.writeUInt16BE(data.ID, 0);

		let flags = 0;
		flags |= data.QR << 15;
		flags |= data.OPCODE << 11;
		flags |= data.AA << 10;
		flags |= data.TC << 9;
		flags |= data.RD << 8;
		flags |= data.RA << 7;
		flags |= data.Z << 4;
		flags |= data.RCODE << 0;

		buffer.writeUInt16BE(flags, 2);
		buffer.writeUInt16BE(data.QDCOUNT, 4);
		buffer.writeUInt16BE(data.ANCOUNT, 6);
		buffer.writeUInt16BE(data.NSCOUNT, 8);
		buffer.writeUInt16BE(data.ARCOUNT, 10);

		return buffer;
	}

	decode() {
		const ID = parseInt(this.data.toString('hex', 0, 2), 16);

		const QR = (parseInt(this.data.toString('hex', 2, 4), 16) >> 15) & 0x1;
		const OPCODE =
			(parseInt(this.data.toString('hex', 2, 4), 16) >> 11) & 0xf;
		const AA = (parseInt(this.data.toString('hex', 2, 4), 16) >> 10) & 0x1;
		const TC = (parseInt(this.data.toString('hex', 2, 4), 16) >> 9) & 0x1;
		const RD = (parseInt(this.data.toString('hex', 2, 4), 16) >> 8) & 0x1;
		const RA = (parseInt(this.data.toString('hex', 2, 4), 16) >> 7) & 0x1;
		const Z = (parseInt(this.data.toString('hex', 2, 4), 16) >> 4) & 0x7;
		const RCODE =
			(parseInt(this.data.toString('hex', 2, 4), 16) >> 0) & 0xf;

		const QDCOUNT = parseInt(this.data.toString('hex', 4, 6), 16);
		const ANCOUNT = parseInt(this.data.toString('hex', 6, 8), 16);
		const NSCOUNT = parseInt(this.data.toString('hex', 8, 10), 16);
		const ARCOUNT = parseInt(this.data.toString('hex', 10, 12), 16);

		return {
			data: {
				ID,
				QR,
				OPCODE,
				AA,
				TC,
				RD,
				RA,
				Z,
				RCODE,
				QDCOUNT,
				ANCOUNT,
				NSCOUNT,
				ARCOUNT
			} as DNSHeader,
			offset: 12
		};
	}
}

export class QuestionsParser implements DNSParser<DNSQuestion[]> {
	#count: number;
	#startAt = 0;

	constructor(private data: Buffer) {
		const headerParser = new HeaderParser(data);
		const {
			data: { QDCOUNT },
			offset
		} = headerParser.decode();

		this.#count = QDCOUNT;
		this.#startAt = offset;
	}

	encode(data: DNSQuestion[]) {
		return Buffer.concat(
			data.map(({ name, type, class: _class }) => {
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
			})
		);
	}

	decode() {
		let offset = this.#startAt;
		const questions: DNSQuestion[] = [];
		for (let i = 0; i < this.#count; i++) {
			const nameStart = offset;
			const nameEnd = this.data.indexOf('\x00', nameStart);
			const nameBuffer = this.data.subarray(nameStart, nameEnd + 1);
			const name = this.#getDomainName(nameBuffer);
			const isPointerLabel = nameBuffer.includes(0xc0);

			const typeStart = isPointerLabel ? nameEnd : nameEnd + 1;
			const typeEnd = typeStart + 2;
			const type = parseInt(
				this.data.toString('hex', typeStart, typeEnd),
				16
			);

			const classStart = typeEnd;
			const classEnd = classStart + 2;
			const _class = parseInt(
				this.data.toString('hex', classStart, classEnd),
				16
			);

			questions.push({ name: name.join('.'), type, class: _class });
			offset = classEnd;
		}

		return { data: questions, offset };
	}

	#getDomainName(subSeq: Buffer, _name: string[] = []): string[] {
		const name: string[] = [];
		for (let i = 0; subSeq[i] !== 0x00; ) {
			if (subSeq[i] === 0xc0) {
				// pointer label
				return this.#getDomainName(
					this.data.subarray(subSeq[i + 1]),
					name
				);
			} else {
				const length = subSeq[i];
				const labelStart = i + 1;
				const labelEnd = labelStart + length;
				name.push(subSeq.toString('utf-8', labelStart, labelEnd));
				i = labelEnd;
			}
		}

		return [..._name, ...name];
	}
}

export class AnswersParser implements DNSParser<DNSAnswer[]> {
	#count: number;
	#startAt = 0;

	constructor(private data: Buffer) {
		const headerParser = new HeaderParser(data);
		const questionsParser = new QuestionsParser(data);

		this.#count = headerParser.decode().data.ANCOUNT;
		this.#startAt = questionsParser.decode().offset;
	}

	encode(data: DNSAnswer[]) {
		return Buffer.concat(
			data.map(({ name, type, class: _class, ttl, length, data }) => {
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
			})
		);
	}

	decode() {
		let offset = this.#startAt;
		const answers: DNSAnswer[] = [];
		for (let i = 0; i < this.#count; i++) {
			const nameStart = offset;
			const nameEnd = this.data.indexOf('\x00', nameStart);
			const isPointerLabel = this.data[nameStart] === 0xc0;
			let name: string[];
			if (isPointerLabel) {
				name = this.#getDomainName(
					this.data.subarray(this.data[nameStart + 1])
				);
			} else {
				name = this.#getDomainName(this.data.subarray(nameStart));
			}

			const typeStart = isPointerLabel ? nameStart + 1 : nameEnd + 1;
			const typeEnd = typeStart + 2;
			const type = parseInt(
				this.data.toString('hex', typeStart, typeEnd),
				16
			);

			const classStart = typeEnd;
			const classEnd = classStart + 2;
			const _class = parseInt(
				this.data.toString('hex', classStart, classEnd),
				16
			);

			const ttlStart = classEnd;
			const ttlEnd = ttlStart + 4;
			const ttl = parseInt(
				this.data.toString('hex', ttlStart, ttlEnd),
				16
			);

			const lengthStart = ttlEnd;
			const lengthEnd = lengthStart + 2;
			const length = parseInt(
				this.data.toString('hex', lengthStart, lengthEnd),
				16
			);

			const dataStart = lengthEnd;
			const dataEnd = dataStart + length;
			const data = this.data
				.subarray(dataStart, dataEnd)
				// @ts-ignore
				.map((addr) => addr.toString())
				.join('.');

			answers.push({
				name: name.join('.'),
				type,
				class: _class,
				ttl,
				length,
				data
			});

			offset += dataEnd;
		}

		return { data: answers, offset };
	}

	#getDomainName(subSeq: Buffer) {
		const name: string[] = [];
		for (let i = 0; subSeq[i] !== 0x00; ) {
			const length = subSeq[i];
			const labelStart = i + 1;
			const labelEnd = labelStart + length;
			name.push(subSeq.toString('utf-8', labelStart, labelEnd));
			i = labelEnd;
		}

		return name;
	}
}
