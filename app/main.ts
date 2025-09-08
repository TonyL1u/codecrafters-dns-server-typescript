import * as dgram from 'dgram';

import { DNSMessage } from './dns-message';
import { type DNSHeader, type DNSQuestion } from './types';

// You can use print statements as follows for debugging, they'll be visible when running tests.
console.log('Logs from your program will appear here!');

// Uncomment this block to pass the first stage
const udpSocket: dgram.Socket = dgram.createSocket('udp4');
udpSocket.bind(2053, '127.0.0.1');

udpSocket.on('message', (data, remoteAddr) => {
	try {
		console.log(
			`Received data from ${remoteAddr.address}:${remoteAddr.port}`
		);
		const { ID, OPCODE, RD } = parseHeader(data);
		const questions = parseQuestions(data);
		const message = new DNSMessage({
			header: {
				ID,
				QR: 1,
				OPCODE,
				AA: 0,
				TC: 0,
				RD,
				RA: 0,
				Z: 0,
				RCODE: OPCODE === 0 ? 0 : 4,
				QDCOUNT: questions.length,
				ANCOUNT: questions.length,
				NSCOUNT: 0,
				ARCOUNT: 0
			},
			questions,
			answers: questions.map((question) => {
				return {
					...question,
					ttl: 60,
					length: 4,
					data: '8.8.8.8'
				};
			})
		});
		const response = message.toBuffer();

		udpSocket.send(response, remoteAddr.port, remoteAddr.address);
	} catch (e) {
		console.log(`Error sending data: ${e}`);
	}
});

const parseHeader = (data: Buffer): DNSHeader => {
	const ID = parseInt(data.toString('hex', 0, 2), 16);

	const QR = (parseInt(data.toString('hex', 2, 4), 16) >> 15) & 0x1;
	const OPCODE = (parseInt(data.toString('hex', 2, 4), 16) >> 11) & 0xf;
	const AA = (parseInt(data.toString('hex', 2, 4), 16) >> 10) & 0x1;
	const TC = (parseInt(data.toString('hex', 2, 4), 16) >> 9) & 0x1;
	const RD = (parseInt(data.toString('hex', 2, 4), 16) >> 8) & 0x1;
	const RA = (parseInt(data.toString('hex', 2, 4), 16) >> 7) & 0x1;
	const Z = (parseInt(data.toString('hex', 2, 4), 16) >> 4) & 0x7;
	const RCODE = (parseInt(data.toString('hex', 2, 4), 16) >> 0) & 0xf;

	const QDCOUNT = parseInt(data.toString('hex', 4, 6), 16);
	const ANCOUNT = parseInt(data.toString('hex', 6, 8), 16);
	const NSCOUNT = parseInt(data.toString('hex', 8, 10), 16);
	const ARCOUNT = parseInt(data.toString('hex', 10, 12), 16);

	return {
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
	};
};

const parseQuestions = (data: Buffer) => {
	const questions: DNSQuestion[] = [];
	const questionPart = data.subarray(12);
	const getName = (subSeq: Buffer, _name: string[] = []) => {
		const name: string[] = [];
		for (let i = 0; subSeq[i] !== 0x00; ) {
			if (subSeq[i] === 0xc0) {
				return getName(data.subarray(subSeq[i + 1]), name);
			} else {
				const length = subSeq[i];
				const labelStart = i + 1;
				const labelEnd = labelStart + length;
				name.push(subSeq.toString('utf-8', labelStart, labelEnd));
				i = labelEnd;
			}
		}

		return [..._name, ...name];
	};

	let offset = 0;
	while (offset < questionPart.length) {
		const nameStart = offset;
		const nameEnd = questionPart.indexOf('\x00', nameStart);
		const nameBuffer = questionPart.subarray(nameStart, nameEnd + 1);
		const name = getName(nameBuffer);
		const isCompressed = nameBuffer.includes(0xc0);

		const typeStart = isCompressed ? nameEnd : nameEnd + 1;
		const typeEnd = typeStart + 2;
		const type = parseInt(
			questionPart.toString('hex', typeStart, typeEnd),
			16
		);

		const classStart = typeEnd;
		const classEnd = classStart + 2;
		const _class = parseInt(
			questionPart.toString('hex', classStart, classEnd),
			16
		);

		questions.push({ name: name.join('.'), type, class: _class });
		offset += classEnd;
	}

	return questions;
};
