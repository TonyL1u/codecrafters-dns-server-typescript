import * as dgram from 'dgram';

import { DNSMessage } from './dns-message';
import { RRClassEnum, RRTypeEnum, type DNSHeader } from './types';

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
				QDCOUNT: 1,
				ANCOUNT: 1,
				NSCOUNT: 0,
				ARCOUNT: 0
			},
			questions: [
				{
					name: 'codecrafters.io',
					type: RRTypeEnum.A,
					class: RRClassEnum.IN
				}
			],
			answers: [
				{
					name: 'codecrafters.io',
					type: RRTypeEnum.A,
					class: RRClassEnum.IN,
					ttl: 60,
					length: 4,
					data: '8.8.8.8'
				}
			]
		});
		const response = message.toBuffer();

		udpSocket.send(response, remoteAddr.port, remoteAddr.address);
	} catch (e) {
		console.log(`Error sending data: ${e}`);
	}
});

const parseHeader = (header: Buffer): DNSHeader => {
	const ID = parseInt(header.toString('hex', 0, 2), 16);

	const QR = (parseInt(header.toString('hex', 2, 4), 16) >> 15) & 0x1;
	const OPCODE = (parseInt(header.toString('hex', 2, 4), 16) >> 11) & 0xf;
	const AA = (parseInt(header.toString('hex', 2, 4), 16) >> 10) & 0x1;
	const TC = (parseInt(header.toString('hex', 2, 4), 16) >> 9) & 0x1;
	const RD = (parseInt(header.toString('hex', 2, 4), 16) >> 8) & 0x1;
	const RA = (parseInt(header.toString('hex', 2, 4), 16) >> 7) & 0x1;
	const Z = (parseInt(header.toString('hex', 2, 4), 16) >> 4) & 0x7;
	const RCODE = (parseInt(header.toString('hex', 2, 4), 16) >> 0) & 0xf;

	const QDCOUNT = parseInt(header.toString('hex', 4, 6), 16);
	const ANCOUNT = parseInt(header.toString('hex', 6, 8), 16);
	const NSCOUNT = parseInt(header.toString('hex', 8, 10), 16);
	const ARCOUNT = parseInt(header.toString('hex', 10, 12), 16);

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
